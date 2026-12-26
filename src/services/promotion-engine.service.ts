import { CouponRedemptionStatus, CouponStatus, PromotionType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { FLAT_SHIPPING_FEE, FREE_SHIPPING_THRESHOLD } from "@/lib/constants";
import type { CouponConditionInput, CouponTargetingConfig } from "@/lib/validations/coupon";
import {
  calculatePromotionDiscount,
  resolveStackingAndPriority,
  type CartLineContext,
  type ComputedDiscountResult,
} from "@/services/promotion-discount-engine.service";
import {
  evaluateCouponEligibility,
  type CustomerEligibilityContext,
  type EligibilityTargetCoupon,
} from "@/services/promotion-eligibility.service";

export interface CartItemInput {
  productId?: string;
  variantId?: string;
  sku?: string;
  quantity: number;
}

const couponFullInclude = {
  conditions: true,
  productRules: true,
  categoryRules: true,
  customerRules: true,
} as const;

function mapCouponRecord(
  coupon: any,
  customerRedeemedCount = 0
): EligibilityTargetCoupon {
  return {
    id: coupon.id,
    name: coupon.name || coupon.code,
    code: coupon.code,
    description: coupon.description,
    promotionType: coupon.promotionType,
    discountType: coupon.discountType,
    discountValue: Number(coupon.discountValue),
    minOrderAmount: Number(coupon.minOrderAmount),
    maxDiscountAmount: coupon.maxDiscountAmount
      ? Number(coupon.maxDiscountAmount)
      : null,
    minEligibleQuantity: coupon.minEligibleQuantity ?? null,
    maxEligibleQuantity: coupon.maxEligibleQuantity ?? null,
    buyQuantity: coupon.buyQuantity ?? null,
    getQuantity: coupon.getQuantity ?? null,
    isStackable: Boolean(coupon.isStackable),
    isExclusive: Boolean(coupon.isExclusive),
    priority: coupon.priority ?? 0,
    status: coupon.status,
    isActive: Boolean(coupon.isActive),
    startsAt: coupon.startsAt ?? null,
    expiresAt: coupon.expiresAt ?? null,
    usageLimit: coupon.usageLimit ?? null,
    usageLimitPerCustomer: coupon.usageLimitPerCustomer ?? null,
    usedCount: coupon.usedCount ?? 0,
    firstOrderOnly: Boolean(coupon.firstOrderOnly),
    newCustomersOnly: Boolean(coupon.newCustomersOnly),
    existingCustomersOnly: Boolean(coupon.existingCustomersOnly),
    ruleMatchMode: coupon.ruleMatchMode,
    targetingConfig: (coupon.targetingConfig as CouponTargetingConfig) ?? null,
    includedProductIds: (coupon.productRules ?? [])
      .filter((r: any) => !r.isExcluded)
      .map((r: any) => r.productId),
    excludedProductIds: (coupon.productRules ?? [])
      .filter((r: any) => r.isExcluded)
      .map((r: any) => r.productId),
    includedCategoryIds: (coupon.categoryRules ?? [])
      .filter((r: any) => !r.isExcluded)
      .map((r: any) => r.categoryId),
    excludedCategoryIds: (coupon.categoryRules ?? [])
      .filter((r: any) => r.isExcluded)
      .map((r: any) => r.categoryId),
    includedCustomerIds: (coupon.customerRules ?? [])
      .filter((r: any) => !r.isExcluded)
      .map((r: any) => r.customerId),
    excludedCustomerIds: (coupon.customerRules ?? [])
      .filter((r: any) => r.isExcluded)
      .map((r: any) => r.customerId),
    conditions: (coupon.conditions ?? []).map((c: any) => ({
      field: c.field as CouponConditionInput["field"],
      operator: c.operator as CouponConditionInput["operator"],
      value: c.valueJson as CouponConditionInput["value"],
      groupIndex: c.groupIndex ?? 0,
    })),
    customerRedeemedCount,
  };
}

/**
 * Resolve authoritative cart line contexts from the database.
 * Never trusts client-supplied unit prices or totals.
 */
export async function resolveCartLineContexts(
  items: CartItemInput[]
): Promise<{ lines: CartLineContext[]; subtotal: number; taxAmount: number }> {
  const lines: CartLineContext[] = [];
  let subtotal = 0;
  let taxAmount = 0;

  for (const item of items) {
    const qty = Math.max(0, Math.floor(item.quantity));
    if (qty <= 0) continue;

    let variant = null;
    if (item.variantId) {
      variant = await prisma.productVariant.findUnique({
        where: { id: item.variantId },
        include: {
          product: {
            include: { category: { select: { id: true, slug: true } } },
          },
        },
      });
    }
    if (!variant && (item.sku || item.variantId || item.productId)) {
      variant = await prisma.productVariant.findFirst({
        where: {
          isActive: true,
          OR: [
            ...(item.sku ? [{ sku: item.sku }] : []),
            ...(item.variantId ? [{ sku: item.variantId }, { productId: item.variantId }] : []),
            ...(item.productId ? [{ productId: item.productId }] : []),
          ],
        },
        include: {
          product: {
            include: { category: { select: { id: true, slug: true } } },
          },
        },
      });
    }

    if (!variant) continue;

    const unitPrice = Number(variant.sellingPrice);
    const lineTotal = Math.round(unitPrice * qty * 100) / 100;
    subtotal += lineTotal;

    const gstRate = Number(variant.product?.gstRate ?? 12);
    const gstIncluded = Boolean(variant.product?.gstIncluded);
    taxAmount += gstIncluded
      ? (lineTotal * gstRate) / (100 + gstRate)
      : (lineTotal * gstRate) / 100;

    lines.push({
      productId: variant.productId,
      variantId: variant.id,
      sku: variant.sku,
      name: variant.product.name,
      categoryId: variant.product.categoryId,
      categorySlug: variant.product.category?.slug ?? null,
      subcategoryId: variant.product.subcategoryId ?? null,
      brand: variant.product.brand ?? null,
      targetAgeGroup: variant.product.targetAgeGroup ?? null,
      unitPrice,
      quantity: qty,
      lineTotal,
    });
  }

  return {
    lines,
    subtotal: Math.round(subtotal * 100) / 100,
    taxAmount: Math.round(taxAmount * 100) / 100,
  };
}

/**
 * Load customer eligibility context (including consented child profiles).
 */
export async function loadCustomerEligibilityContext(params: {
  userId?: string | null;
  customerId?: string | null;
  shippingState?: string | null;
  shippingPincode?: string | null;
}): Promise<CustomerEligibilityContext> {
  const { userId, customerId, shippingState, shippingPincode } = params;

  const customer = customerId
    ? await prisma.customer.findUnique({
        where: { id: customerId },
        include: {
          children: {
            include: { interests: { select: { categoryId: true } } },
          },
          orders: {
            where: { status: { not: "CANCELLED" } },
            orderBy: { createdAt: "desc" },
            take: 1,
            select: { createdAt: true },
          },
          couponAssignments: {
            where: { usedAt: null },
            select: { couponId: true },
          },
        },
      })
    : userId
      ? await prisma.customer.findUnique({
          where: { userId },
          include: {
            children: {
              include: { interests: { select: { categoryId: true } } },
            },
            orders: {
              where: { status: { not: "CANCELLED" } },
              orderBy: { createdAt: "desc" },
              take: 1,
              select: { createdAt: true },
            },
            couponAssignments: {
              where: { usedAt: null },
              select: { couponId: true },
            },
          },
        })
      : null;

  if (!customer) {
    return {
      customerId: null,
      isRegistered: Boolean(userId),
      totalOrders: 0,
      lifetimeValue: 0,
      lastOrderAt: null,
      children: [],
      assignedCouponIds: [],
      shippingState: shippingState ?? null,
      shippingPincode: shippingPincode ?? null,
    };
  }

  return {
    customerId: customer.id,
    isRegistered: Boolean(customer.userId || userId),
    totalOrders: customer.totalOrders,
    lifetimeValue: Number(customer.lifetimeValue),
    lastOrderAt: customer.orders[0]?.createdAt ?? null,
    children: customer.children.map((ch) => ({
      dateOfBirth: ch.dateOfBirth,
      parentalConsentGiven: ch.parentalConsentGiven,
      interestCategoryIds: ch.interests.map((i) => i.categoryId),
    })),
    assignedCouponIds: customer.couponAssignments.map((a) => a.couponId),
    shippingState: shippingState ?? null,
    shippingPincode: shippingPincode ?? null,
  };
}

/**
 * Centralised Promotion Engine — authoritative backend evaluation used across
 * cart, checkout, product pages, customer dashboard, and future mobile app.
 */
export async function evaluatePromotions(params: {
  items: CartItemInput[];
  couponCode?: string | null;
  userId?: string | null;
  customerId?: string | null;
  shippingState?: string | null;
  shippingPincode?: string | null;
}) {
  const now = new Date();
  const { lines, subtotal, taxAmount } = await resolveCartLineContexts(params.items);
  const customer = await loadCustomerEligibilityContext({
    userId: params.userId,
    customerId: params.customerId,
    shippingState: params.shippingState,
    shippingPincode: params.shippingPincode,
  });

  const baseShippingFee =
    subtotal >= FREE_SHIPPING_THRESHOLD || subtotal === 0 ? 0 : FLAT_SHIPPING_FEE;

  const activeCouponsRaw = await prisma.coupon.findMany({
    where: {
      isActive: true,
      status: CouponStatus.ACTIVE,
      OR: [{ startsAt: null }, { startsAt: { lte: now } }],
      AND: [{ OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] }],
    },
    include: couponFullInclude,
    orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
  });

  // Load customer redemption counts in one batched query
  const redeemedCountMap = new Map<string, number>();
  if (customer.customerId && activeCouponsRaw.length > 0) {
    const counts = await prisma.couponRedemption.groupBy({
      by: ["couponId"],
      where: {
        customerId: customer.customerId,
        couponId: { in: activeCouponsRaw.map((c) => c.id) },
        status: {
          in: [
            CouponRedemptionStatus.REDEEMED,
            CouponRedemptionStatus.PENDING_PAYMENT,
          ],
        },
      },
      _count: { id: true },
    });
    for (const row of counts) {
      redeemedCountMap.set(row.couponId, row._count.id);
    }
  }

  const eligibleOffers: ComputedDiscountResult[] = [];
  const candidateMatches: Array<{
    promotion: EligibilityTargetCoupon;
    result: ComputedDiscountResult;
  }> = [];

  const normalizedInputCode = params.couponCode?.trim().toUpperCase() || null;
  let couponError: string | null = null;
  let matchedExplicitCoupon: EligibilityTargetCoupon | null = null;

  for (const raw of activeCouponsRaw) {
    const mapped = mapCouponRecord(raw, redeemedCountMap.get(raw.id) ?? 0);
    const check = evaluateCouponEligibility({
      coupon: mapped,
      cartLines: lines,
      cartSubtotal: subtotal,
      customer,
      now,
    });

    if (normalizedInputCode && mapped.code === normalizedInputCode) {
      matchedExplicitCoupon = mapped;
      if (!check.eligible) {
        couponError = check.reason || `Coupon ${normalizedInputCode} is not eligible.`;
      }
    }

    if (!check.eligible) continue;

    const computed = calculatePromotionDiscount({
      promotion: mapped,
      lines,
      cartSubtotal: subtotal,
      shippingFee: baseShippingFee,
    });

    // Only surface non-private coupons in public offers list unless assigned to this customer
    const isPrivate =
      mapped.includedCustomerIds.length > 0 ||
      mapped.discountType === "CUSTOMER_SPECIFIC";
    const isAssigned =
      Boolean(customer.customerId && mapped.includedCustomerIds.includes(customer.customerId)) ||
      customer.assignedCouponIds.includes(mapped.id);

    if (
      (!isPrivate || isAssigned) &&
      (computed.discountAmount > 0 || computed.shippingDiscountAmount > 0)
    ) {
      eligibleOffers.push(computed);
    }

    const isAuto = mapped.promotionType === PromotionType.AUTOMATIC;
    const isEnteredCoupon = Boolean(
      normalizedInputCode && mapped.code === normalizedInputCode
    );
    if (isAuto || isEnteredCoupon) {
      candidateMatches.push({ promotion: mapped, result: computed });
    }
  }

  if (normalizedInputCode && !matchedExplicitCoupon) {
    couponError = `Coupon "${normalizedInputCode}" is invalid, expired, or inactive.`;
  }

  const resolved = resolveStackingAndPriority({
    candidates: candidateMatches,
    cartSubtotal: subtotal,
    shippingFee: baseShippingFee,
    allowMultipleCoupons: false,
  });

  const finalShippingFee = Math.max(
    0,
    Math.round((baseShippingFee - resolved.totalShippingDiscount) * 100) / 100
  );
  const netSubtotal = Math.max(
    0,
    Math.round((subtotal - resolved.totalItemDiscount) * 100) / 100
  );
  const finalPayable = Math.max(0, Math.round((netSubtotal + finalShippingFee) * 100) / 100);

  return {
    valid: !couponError,
    error: couponError,
    subtotal,
    taxAmount,
    baseShippingFee,
    shippingFee: finalShippingFee,
    discountAmount: resolved.totalItemDiscount,
    shippingDiscountAmount: resolved.totalShippingDiscount,
    totalDiscount:
      Math.round((resolved.totalItemDiscount + resolved.totalShippingDiscount) * 100) / 100,
    finalPayable,
    appliedPromotions: resolved.applied,
    eligibleOffers: eligibleOffers.slice(0, 12),
    lines,
  };
}

/**
 * Customer Account "My Offers" dashboard data:
 * returns available/applicable, used, and expired coupons without ever
 * leaking another customer's private assignments.
 */
export async function getCustomerOffersDashboard(userId: string) {
  const now = new Date();
  const customer = await loadCustomerEligibilityContext({ userId });

  const [allCoupons, redemptions] = await Promise.all([
    prisma.coupon.findMany({
      where: {
        status: { not: CouponStatus.ARCHIVED },
      },
      include: couponFullInclude,
      orderBy: [{ priority: "desc" }, { expiresAt: "asc" }],
    }),
    customer.customerId
      ? prisma.couponRedemption.findMany({
          where: {
            customerId: customer.customerId,
            status: CouponRedemptionStatus.REDEEMED,
          },
          include: {
            coupon: { select: { id: true, code: true, name: true, description: true, discountType: true, discountValue: true } },
            order: { select: { orderNumber: true, createdAt: true } },
          },
          orderBy: { redeemedAt: "desc" },
        })
      : Promise.resolve([]),
  ]);

  const redeemedByCoupon = new Map<string, number>();
  for (const r of redemptions) {
    redeemedByCoupon.set(r.couponId, (redeemedByCoupon.get(r.couponId) ?? 0) + 1);
  }

  const available: Array<{
    id: string;
    name: string;
    code: string;
    description: string | null;
    discountType: string;
    discountValue: number;
    minOrderAmount: number;
    maxDiscountAmount: number | null;
    expiresAt: string | null;
    isPrivate: boolean;
    applicableNow: boolean;
    reason?: string;
  }> = [];
  const expired: Array<{
    id: string;
    name: string;
    code: string;
    description: string | null;
    discountType: string;
    discountValue: number;
    expiresAt: string | null;
  }> = [];

  for (const raw of allCoupons) {
    const mapped = mapCouponRecord(raw, redeemedByCoupon.get(raw.id) ?? 0);

    // Privacy guard: NEVER leak private/customer-specific coupons to other customers
    const isPrivate =
      mapped.includedCustomerIds.length > 0 ||
      mapped.discountType === "CUSTOMER_SPECIFIC";
    const isAssigned =
      Boolean(customer.customerId && mapped.includedCustomerIds.includes(customer.customerId)) ||
      customer.assignedCouponIds.includes(mapped.id);

    if (isPrivate && !isAssigned) continue;

    const isExpired =
      mapped.status === CouponStatus.EXPIRED ||
      (mapped.expiresAt !== null && mapped.expiresAt <= now);

    if (isExpired) {
      expired.push({
        id: mapped.id,
        name: mapped.name,
        code: mapped.code,
        description: mapped.description,
        discountType: mapped.discountType,
        discountValue: mapped.discountValue,
        expiresAt: mapped.expiresAt ? mapped.expiresAt.toISOString() : null,
      });
      continue;
    }

    if (!mapped.isActive || mapped.status !== CouponStatus.ACTIVE) continue;

    const alreadyUsedUp =
      mapped.usageLimitPerCustomer !== null &&
      (redeemedByCoupon.get(mapped.id) ?? 0) >= mapped.usageLimitPerCustomer;

    if (alreadyUsedUp) continue;

    available.push({
      id: mapped.id,
      name: mapped.name,
      code: mapped.code,
      description: mapped.description,
      discountType: mapped.discountType,
      discountValue: mapped.discountValue,
      minOrderAmount: mapped.minOrderAmount,
      maxDiscountAmount: mapped.maxDiscountAmount,
      expiresAt: mapped.expiresAt ? mapped.expiresAt.toISOString() : null,
      isPrivate,
      applicableNow:
        (!mapped.startsAt || mapped.startsAt <= now) &&
        (!mapped.firstOrderOnly || customer.totalOrders === 0) &&
        (!mapped.existingCustomersOnly || customer.totalOrders >= 1),
    });
  }

  return {
    available,
    used: redemptions.map((r) => ({
      id: r.id,
      code: r.coupon.code,
      name: r.coupon.name || r.coupon.code,
      discountAmount: Number(r.discountAmount),
      orderNumber: r.order.orderNumber,
      redeemedAt: r.redeemedAt?.toISOString() ?? r.createdAt.toISOString(),
    })),
    expired,
  };
}
