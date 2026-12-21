import crypto from "crypto";
import { CouponDiscountType, OrderChannel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { FLAT_SHIPPING_FEE, FREE_SHIPPING_THRESHOLD, GIFT_WRAP_FEE } from "@/lib/constants";
import { ValidationError } from "@/lib/errors";
import { checkPincodeServiceability } from "@/actions/delivery.actions";
import { computeCouponDiscount, validateCouponCode } from "./coupon.service";
import { createOrder } from "./order.service";
import {
  createPaymentIntent,
  fetchRazorpayOrder,
  type RazorpayLineItem,
} from "./payment.service";
import type { ValidatedMagicCheckoutOrderInput } from "@/lib/validations/storefront";

export interface MagicPromotionPayload {
  reference_id: string;
  code: string;
  type: "coupon";
  value: number;
  value_type: "fixed_amount" | "percentage";
  description: string;
}

export interface MagicShippingAddressInput {
  id?: string;
  zipcode?: string;
  postal_code?: string;
  state?: string;
  city?: string;
  country?: string;
  line1?: string;
  line2?: string;
}

export interface MagicShippingAddressResponse {
  id?: string;
  zipcode: string;
  country: string;
  shipping_fee: number; // paise
  cod: boolean;
  cod_fee: number; // paise
  serviceable: boolean;
  is_serviceable: boolean;
  is_cod_serviceable: boolean;
  estimated_delivery_date?: string;
}

/**
 * Pure helper: formats a Toyque Coupon record into Razorpay Magic Checkout promotion format.
 * Fixed amounts are returned in paise (integer subunits). Percentage uses integer basis / percentage
 * consistent with computed discount caps.
 */
export function formatCouponForMagicCheckout(coupon: {
  id: string;
  code: string;
  discountType: CouponDiscountType;
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount?: number | null;
  description?: string | null;
  subtotal: number;
}): MagicPromotionPayload {
  const computedDiscountRupees = computeCouponDiscount({
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
    minOrderAmount: coupon.minOrderAmount,
    maxDiscountAmount: coupon.maxDiscountAmount,
    subtotal: coupon.subtotal,
  });

  // Returning the exact capped discount as fixed_amount in paise guarantees Toyque's
  // maxDiscountAmount and rounding rules are always honoured inside Razorpay Magic Checkout.
  const valueInPaise = Math.round(computedDiscountRupees * 100);
  const defaultDesc =
    coupon.discountType === CouponDiscountType.PERCENTAGE
      ? `${coupon.discountValue}% off on your order`
      : `Flat ₹${coupon.discountValue.toFixed(0)} off on your order`;

  return {
    reference_id: coupon.id,
    code: coupon.code,
    type: "coupon",
    value: valueInPaise,
    value_type: "fixed_amount",
    description: coupon.description?.trim() || defaultDesc,
  };
}

/**
 * Pure helper: computes prepaid-only Magic Checkout shipping quote in paise.
 */
export function computeMagicShippingQuote(subtotalRupees: number): {
  shippingFeePaise: number;
  codAvailable: false;
  codFeePaise: 0;
} {
  const feeRupees =
    subtotalRupees >= FREE_SHIPPING_THRESHOLD || subtotalRupees <= 0
      ? 0
      : FLAT_SHIPPING_FEE;
  return {
    shippingFeePaise: Math.round(feeRupees * 100),
    codAvailable: false,
    codFeePaise: 0,
  };
}

/**
 * Find Toyque Order linked to a Razorpay gatewayOrderId (order_xxx).
 */
async function findOrderByRazorpayOrderId(razorpayOrderId: string) {
  if (!razorpayOrderId) return null;

  const attempt = await prisma.paymentAttempt.findFirst({
    where: { gatewayOrderId: razorpayOrderId },
    include: {
      payment: {
        include: {
          order: {
            include: {
              items: true,
              customer: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return attempt?.payment?.order ?? null;
}

/**
 * Create a pending Toyque order + Razorpay Magic Checkout order (`line_items_total` + `line_items`).
 * Customer phone/name/address are collected inside Razorpay's Magic Checkout modal and synced
 * back via `hydrateMagicOrderFromRazorpay` after payment completes.
 */
export async function createMagicCheckoutOrder(
  input: ValidatedMagicCheckoutOrderInput,
  authenticatedCustomerId?: string | null
) {
  const { items, couponCode, giftWrap, giftMessage, prefill } = input;

  // 1. Resolve variants safely from variantId, productId, or SKU
  const resolvedItems: { variantId: string; quantity: number }[] = [];
  for (const item of items) {
    let targetVariantId = item.variantId;
    if (!targetVariantId && item.productId) {
      const v = await prisma.productVariant.findFirst({
        where: { productId: item.productId, isActive: true },
        orderBy: { createdAt: "asc" },
      });
      if (v) targetVariantId = v.id;
    }
    if (targetVariantId) {
      const exists = await prisma.productVariant.findUnique({
        where: { id: targetVariantId },
      });
      if (exists) {
        resolvedItems.push({ variantId: exists.id, quantity: item.quantity });
      } else {
        const fallback = await prisma.productVariant.findFirst({
          where: {
            OR: [
              { productId: targetVariantId },
              { sku: targetVariantId },
              { barcode: targetVariantId },
            ],
            isActive: true,
          },
        });
        if (fallback) {
          resolvedItems.push({ variantId: fallback.id, quantity: item.quantity });
        }
      }
    }
  }

  if (resolvedItems.length === 0) {
    throw new ValidationError("No valid product variants found in order items");
  }

  const resolvedVariants = await prisma.productVariant.findMany({
    where: { id: { in: resolvedItems.map((i) => i.variantId) } },
    select: {
      id: true,
      sku: true,
      variantName: true,
      sellingPrice: true,
      mrp: true,
      product: {
        select: {
          name: true,
          gstRate: true,
          gstIncluded: true,
        },
      },
    },
  });

  const computedSubtotal = resolvedItems.reduce((sum, item) => {
    const variant = resolvedVariants.find((v) => v.id === item.variantId);
    return sum + (variant ? Number(variant.sellingPrice) * item.quantity : 0);
  }, 0);

  const giftWrapFee = giftWrap ? GIFT_WRAP_FEE : 0;

  let discountAmount = 0;
  let validatedCouponCode: string | null = null;
  if (couponCode && couponCode.trim()) {
    const couponResult = await validateCouponCode(couponCode, computedSubtotal);
    discountAmount = couponResult.discountAmount;
    validatedCouponCode = couponResult.code;
  }

  const taxAmount =
    Math.round(
      resolvedItems.reduce((sum, item) => {
        const variant = resolvedVariants.find((v) => v.id === item.variantId);
        if (!variant) return sum;
        const lineTotal = Number(variant.sellingPrice) * item.quantity;
        const gstRate = Number(variant.product?.gstRate ?? 12);
        const isIncluded = Boolean(variant.product?.gstIncluded);
        const itemTax = isIncluded
          ? (lineTotal * gstRate) / (100 + gstRate)
          : (lineTotal * gstRate) / 100;
        return sum + itemTax;
      }, 0) * 100
    ) / 100;

  const netSubtotal = Math.max(0, computedSubtotal - discountAmount);
  const shippingAmount =
    netSubtotal >= FREE_SHIPPING_THRESHOLD || netSubtotal === 0
      ? 0
      : FLAT_SHIPPING_FEE;

  // 2. Resolve customer (authenticated customer if signed in, else temporary placeholder
  // replaced when Razorpay Magic Checkout returns the verified phone/email/address).
  let customer = authenticatedCustomerId
    ? await prisma.customer.findUnique({ where: { id: authenticatedCustomerId } })
    : null;

  if (!customer) {
    const cleanPrefillPhone = prefill?.contact?.replace(/\D/g, "") || "";
    const tenDigitPhone =
      cleanPrefillPhone.length >= 10 ? cleanPrefillPhone.slice(-10) : "";

    if (tenDigitPhone) {
      customer = await prisma.customer.findFirst({
        where: { phone: { endsWith: tenDigitPhone } },
      });
    }

    if (!customer) {
      customer = await prisma.customer.create({
        data: {
          fullName: prefill?.name?.trim() || "Magic Checkout Customer",
          phone: `MAGIC_${crypto.randomUUID()}`,
          email: null,
        },
      });
    }
  }

  // 3. Create pending Toyque order & 15-min inventory soft hold
  const order = await createOrder({
    channel: OrderChannel.WEBSITE_DIRECT,
    customerId: customer.id,
    items: resolvedItems,
    shippingAddress: {
      recipientName: prefill?.name?.trim() || customer.fullName || "Pending Magic Checkout",
      phone: customer.phone.startsWith("MAGIC_") ? "PENDING" : customer.phone,
      line1: "Pending Magic Checkout Address",
      line2: null,
      city: "Pending",
      state: "Pending",
      pincode: "000000",
    },
    discountAmount,
    shippingAmount,
    taxAmount,
    couponCode: validatedCouponCode,
    giftWrap: Boolean(giftWrap),
    giftWrapFee,
    giftMessage: giftMessage?.trim() || null,
    isCod: false,
  });

  if (validatedCouponCode) {
    await prisma.coupon.update({
      where: { code: validatedCouponCode },
      data: { usedCount: { increment: 1 } },
    });
  }

  // 4. Build Razorpay Magic Checkout line_items & line_items_total (mandatory in paise)
  const lineItems: RazorpayLineItem[] = resolvedItems.map((item) => {
    const variant = resolvedVariants.find((v) => v.id === item.variantId)!;
    const offerPricePaise = Math.round(Number(variant.sellingPrice) * 100);
    const mrpPaise = Math.max(
      offerPricePaise,
      Math.round(Number(variant.mrp || variant.sellingPrice) * 100)
    );
    const displayName = variant.variantName
      ? `${variant.product.name} - ${variant.variantName}`
      : variant.product.name;

    return {
      sku: variant.sku || variant.id,
      variant_id: variant.id,
      price: mrpPaise,
      offer_price: offerPricePaise,
      quantity: item.quantity,
      name: displayName.slice(0, 120),
    };
  });

  // Include gift wrap as a line item when opted in so line_items_total matches order total
  if (giftWrap && giftWrapFee > 0) {
    const giftWrapPaise = Math.round(giftWrapFee * 100);
    lineItems.push({
      sku: "GIFT-WRAP",
      variant_id: "GIFT-WRAP",
      price: giftWrapPaise,
      offer_price: giftWrapPaise,
      quantity: 1,
      name: "Toyque Gift Wrapping & Personal Note",
    });
  }

  const lineItemsTotalInPaise = lineItems.reduce(
    (sum, li) => sum + li.offer_price * li.quantity,
    0
  );

  const paymentIntent = await createPaymentIntent({
    orderId: order.id,
    provider: "RAZORPAY",
    magicCheckout: {
      lineItemsTotalInPaise,
      lineItems,
      shippingFeeInPaise: Math.round(shippingAmount * 100),
    },
  });

  return {
    success: true,
    orderId: order.id,
    orderNumber: order.orderNumber,
    paymentStatus: order.paymentStatus,
    status: order.status,
    amountDue: Number(order.amountDue),
    subtotalAmount: Number(order.subtotalAmount),
    discountAmount: Number(order.discountAmount),
    shippingAmount: Number(order.shippingAmount),
    taxAmount: Number(order.taxAmount),
    paymentIntent,
  };
}

/**
 * Razorpay Magic Checkout Shipping Info callback handler.
 * Strictly Prepaid-only (cod: false, cod_fee: 0).
 */
export async function resolveMagicShippingInfo(payload: {
  order_id?: string;
  addresses?: MagicShippingAddressInput[];
}) {
  const razorpayOrderId = String(payload.order_id || "").trim();
  const addresses = Array.isArray(payload.addresses) ? payload.addresses : [];

  const order = razorpayOrderId
    ? await findOrderByRazorpayOrderId(razorpayOrderId)
    : null;

  const subtotalRupees = order
    ? Math.max(0, Number(order.subtotalAmount) - Number(order.discountAmount))
    : 0;

  const results: MagicShippingAddressResponse[] = [];

  for (const addr of addresses) {
    const zipcode = String(addr.zipcode || addr.postal_code || "").trim();
    const country = String(addr.country || "IN").trim().toUpperCase();
    const pinCheck = await checkPincodeServiceability(zipcode, subtotalRupees);
    const quote = computeMagicShippingQuote(subtotalRupees);

    // Estimate delivery ISO date (YYYY-MM-DD)
    const isTamilNadu = ["60", "61", "62", "63", "64"].includes(zipcode.slice(0, 2));
    const etaDays = isTamilNadu ? 2 : 5;
    const etaDate = new Date(Date.now() + etaDays * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    results.push({
      id: addr.id,
      zipcode,
      country,
      serviceable: country === "IN" && pinCheck.isServiceable,
      is_serviceable: country === "IN" && pinCheck.isServiceable,
      shipping_fee: quote.shippingFeePaise,
      cod: false,
      is_cod_serviceable: false,
      cod_fee: 0,
      estimated_delivery_date: etaDate,
    });
  }

  return {
    addresses: results,
    success: true,
    data: {
      shipping_info: results.map((r) => ({
        address_id: r.id,
        is_serviceable: r.is_serviceable,
        is_cod_serviceable: false,
        shipping_fee: r.shipping_fee,
        cod_fee: 0,
        estimated_delivery_date: r.estimated_delivery_date,
      })),
    },
  };
}

/**
 * Razorpay Magic Checkout Get Promotions callback handler.
 */
export async function getMagicPromotions(payload: {
  order_id?: string;
  contact?: string;
  email?: string;
}) {
  const razorpayOrderId = String(payload.order_id || "").trim();
  const order = razorpayOrderId
    ? await findOrderByRazorpayOrderId(razorpayOrderId)
    : null;

  const subtotal = order ? Number(order.subtotalAmount) : 0;
  const now = new Date();

  const coupons = await prisma.coupon.findMany({
    where: {
      isActive: true,
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    },
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  const applicable = coupons.filter((c) => {
    if (c.usageLimit !== null && c.usedCount >= c.usageLimit) return false;
    if (order && subtotal < Number(c.minOrderAmount)) return false;
    return true;
  });

  const promotions: MagicPromotionPayload[] = applicable.map((c) =>
    formatCouponForMagicCheckout({
      id: c.id,
      code: c.code,
      discountType: c.discountType,
      discountValue: Number(c.discountValue),
      minOrderAmount: Number(c.minOrderAmount),
      maxDiscountAmount: c.maxDiscountAmount ? Number(c.maxDiscountAmount) : null,
      description: c.description,
      subtotal: order ? subtotal : Math.max(Number(c.minOrderAmount), 1000),
    })
  );

  return { promotions };
}

/**
 * Razorpay Magic Checkout Apply Promotions callback handler.
 */
export async function applyMagicPromotion(payload: {
  order_id?: string;
  code?: string;
  contact?: string;
  email?: string;
}): Promise<
  | { ok: true; body: { promotion: MagicPromotionPayload } }
  | { ok: false; body: { error: { code: string; description: string } } }
> {
  const code = String(payload.code || "").trim().toUpperCase();
  if (!code) {
    return {
      ok: false,
      body: {
        error: {
          code: "INVALID_PROMOTION",
          description: "Please enter a valid coupon code.",
        },
      },
    };
  }

  const razorpayOrderId = String(payload.order_id || "").trim();
  const order = razorpayOrderId
    ? await findOrderByRazorpayOrderId(razorpayOrderId)
    : null;

  if (!order) {
    return {
      ok: false,
      body: {
        error: {
          code: "ORDER_NOT_FOUND",
          description: "Unable to find the associated checkout order.",
        },
      },
    };
  }

  const subtotal = Number(order.subtotalAmount);

  try {
    const validated = await validateCouponCode(code, subtotal);
    const promotion = formatCouponForMagicCheckout({
      id: validated.couponId,
      code: validated.code,
      discountType: validated.discountType,
      discountValue: validated.discountValue,
      minOrderAmount: 0, // already validated by validateCouponCode
      maxDiscountAmount: null, // validated.discountAmount is exact below
      description: validated.description,
      subtotal,
    });
    // Use exact server-validated discountAmount in paise
    promotion.value = Math.round(validated.discountAmount * 100);
    promotion.value_type = "fixed_amount";

    return { ok: true, body: { promotion } };
  } catch (err) {
    return {
      ok: false,
      body: {
        error: {
          code: "INVALID_PROMOTION",
          description:
            err instanceof Error ? err.message : "Coupon code is not applicable.",
        },
      },
    };
  }
}

/**
 * After Razorpay Magic Checkout payment succeeds, fetch authoritative customer details,
 * shipping address, shipping fee, and applied promotion from Razorpay and persist them
 * on the Toyque Order & Customer record.
 */
export async function hydrateMagicOrderFromRazorpay(
  orderId: string,
  razorpayOrderId: string
): Promise<{ paidAmountRupees: number | null }> {
  const rzpOrder = await fetchRazorpayOrder(razorpayOrderId);
  if (!rzpOrder) {
    return { paidAmountRupees: null };
  }

  const existingOrder = await prisma.order.findUnique({
    where: { id: orderId },
    include: { customer: true },
  });
  if (!existingOrder) {
    return { paidAmountRupees: null };
  }

  const addr = rzpOrder.customer_details?.shipping_address;
  const rawContact =
    addr?.contact || rzpOrder.customer_details?.contact || "";
  const digits = rawContact.replace(/\D/g, "");
  const cleanPhone = digits.length >= 10 ? digits.slice(-10) : "";
  const customerName =
    addr?.name?.trim() || rzpOrder.customer_details?.name?.trim() || "";
  const customerEmail =
    rzpOrder.customer_details?.email?.trim().toLowerCase() || "";

  let resolvedCustomerId = existingOrder.customerId;

  if (cleanPhone && existingOrder.customer.phone.startsWith("MAGIC_")) {
    const existingByPhone = await prisma.customer.findFirst({
      where: { phone: cleanPhone },
    });

    if (existingByPhone && existingByPhone.id !== existingOrder.customerId) {
      resolvedCustomerId = existingByPhone.id;
    } else {
      const emailTaken = customerEmail
        ? await prisma.customer.findFirst({
            where: { email: customerEmail, id: { not: existingOrder.customerId } },
          })
        : null;

      await prisma.customer.update({
        where: { id: existingOrder.customerId },
        data: {
          phone: cleanPhone,
          fullName: customerName || existingOrder.customer.fullName,
          ...(customerEmail && !emailTaken ? { email: customerEmail } : {}),
        },
      });
    }
  }

  const promo = rzpOrder.promotions?.[0];
  const promoDiscountRupees =
    promo?.value && promo.value_type === "fixed_amount"
      ? Math.round(Number(promo.value)) / 100
      : null;

  const rzpShippingFeeRupees =
    typeof rzpOrder.shipping_fee === "number"
      ? Math.round(rzpOrder.shipping_fee) / 100
      : null;

  const rzpFinalAmountRupees =
    typeof rzpOrder.amount === "number"
      ? Math.round(rzpOrder.amount) / 100
      : null;

  await prisma.order.update({
    where: { id: existingOrder.id },
    data: {
      customerId: resolvedCustomerId,
      ...(customerName ? { shippingName: customerName } : {}),
      ...(cleanPhone ? { shippingPhone: cleanPhone } : {}),
      ...(addr?.line1 ? { shippingAddressLine1: addr.line1.trim() } : {}),
      ...(addr?.line2 !== undefined
        ? { shippingAddressLine2: addr.line2?.trim() || null }
        : {}),
      ...(addr?.city ? { shippingCity: addr.city.trim() } : {}),
      ...(addr?.state ? { shippingState: addr.state.trim() } : {}),
      ...(addr?.zipcode ? { shippingPincode: addr.zipcode.trim() } : {}),
      ...(rzpShippingFeeRupees !== null ? { shippingAmount: rzpShippingFeeRupees } : {}),
      ...(promoDiscountRupees !== null ? { discountAmount: promoDiscountRupees } : {}),
      ...(promo?.code ? { couponCode: promo.code.trim().toUpperCase() } : {}),
      ...(rzpFinalAmountRupees !== null && rzpFinalAmountRupees > 0
        ? { totalAmount: rzpFinalAmountRupees, amountDue: rzpFinalAmountRupees }
        : {}),
    },
  });

  if (promo?.code && !existingOrder.couponCode) {
    await prisma.coupon
      .update({
        where: { code: promo.code.trim().toUpperCase() },
        data: { usedCount: { increment: 1 } },
      })
      .catch(() => {});
  }

  return { paidAmountRupees: rzpFinalAmountRupees };
}
