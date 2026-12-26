import { prisma } from "@/lib/prisma";
import { parseMainMenu } from "@/lib/storefront-menu";
import { GIFT_WRAP_FEE } from "@/lib/constants";
import { Prisma, OrderChannel } from "@prisma/client";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { createOrder } from "./order.service";
import { getInstagramAccountMetrics } from "./instagram.service";
import { buildProductSearchWhere, scoreProductSearchMatch } from "@/lib/storefront-search";
import { evaluatePromotions } from "./promotion-engine.service";
import { createPendingRedemptionInTx } from "./promotion-redemption.service";
import { createPaymentIntent } from "./payment.service";
import { trackDelhiveryShipment } from "./delhivery.service";
import { resolveOrCreateCustomerForUser } from "./customer-account.service";
import type { ValidatedStorefrontOrderInput } from "@/lib/validations/storefront";

export interface StorefrontFilterParams {
  categorySlug?: string;
  targetAgeGroup?: string;
  brand?: string;
  isStem?: boolean;
  skill?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  sortBy?: "newest" | "price_asc" | "price_desc" | "popular";
  page?: number;
  pageSize?: number;
}

/**
 * Toyque Public Storefront Service
 * Provides catalog discovery, age-group filtering, structured variant resolution,
 * and dual-key order tracking.
 */

export async function getStorefrontProducts(filters: StorefrontFilterParams = {}) {
  const {
    categorySlug,
    targetAgeGroup,
    brand,
    isStem,
    skill,
    search,
    minPrice,
    maxPrice,
    inStockOnly = false,
    sortBy = "newest",
    page = 1,
    pageSize = 24,
  } = filters;

  const where: Prisma.ProductWhereInput = {
    isActive: true,
  };

  if (categorySlug) {
    if (categorySlug === "jewellery") {
      where.category = {
        slug: {
          in: ["earrings", "bracelets-bangles", "rings", "necklaces-pendants"],
        },
      };
    } else if (categorySlug === "hair-accessories") {
      where.category = {
        slug: {
          in: ["hair-clips", "scrunchies", "bow-collection"],
        },
      };
    } else {
      where.category = { slug: categorySlug };
    }
  }

  if (targetAgeGroup) {
    where.targetAgeGroup = targetAgeGroup;
  }

  if (brand) {
    where.brand = { equals: brand, mode: "insensitive" };
  }

  if (isStem) {
    where.isStem = true;
  }

  if (skill) {
    where.developmentalSkills = { has: skill };
  }

  if (search && search.trim()) {
    where.AND = [buildProductSearchWhere(search)];
  }

  // Variant price and stock filtering
  const variantConditions: Prisma.ProductVariantWhereInput = {
    isActive: true,
  };

  if (minPrice !== undefined || maxPrice !== undefined) {
    variantConditions.sellingPrice = {};
    if (minPrice !== undefined) variantConditions.sellingPrice.gte = minPrice;
    if (maxPrice !== undefined) variantConditions.sellingPrice.lte = maxPrice;
  }

  if (inStockOnly) {
    variantConditions.availableQuantity = { gt: 0 };
  }

  where.variants = {
    some: variantConditions,
  };

  let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: "desc" };
  if (sortBy === "newest") {
    orderBy = { createdAt: "desc" };
  }

  const searchTerm = search?.trim() || "";
  const skip = (page - 1) * pageSize;

  // Fetch full candidate window when sorting by search relevance, price, or popularity so pagination is accurate
  const needsInMemorySort =
    (Boolean(searchTerm) && sortBy === "newest") ||
    sortBy === "price_asc" ||
    sortBy === "price_desc" ||
    sortBy === "popular";

  const [products, totalCount] = await Promise.all([
    prisma.product.findMany({
      where,
      skip: needsInMemorySort ? 0 : skip,
      take: needsInMemorySort ? 500 : pageSize,
      orderBy,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: "asc" } },
        variants: {
          where: { isActive: true },
          select: {
            id: true,
            sku: true,
            variantName: true,
            color: true,
            sizeOrStyle: true,
            packCount: true,
            sellingPrice: true,
            mrp: true,
            availableQuantity: true,
            attributes: true,
            ...(sortBy === "popular" ? { _count: { select: { orderItems: true } } } : {}),
          },
        },
        reviews: {
          where: { status: "APPROVED" },
          select: { rating: true },
        },
      },
    }),
    prisma.product.count({ where }),
  ]);

  let sortedProducts = [...products];
  if (Boolean(searchTerm) && sortBy === "newest") {
    sortedProducts.sort(
      (a, b) =>
        scoreProductSearchMatch(b, searchTerm) - scoreProductSearchMatch(a, searchTerm)
    );
    sortedProducts = sortedProducts.slice(skip, skip + pageSize);
  } else if (sortBy === "price_asc") {
    sortedProducts.sort((a, b) => {
      const minA = a.variants.length > 0 ? Math.min(...a.variants.map((v) => Number(v.sellingPrice))) : 0;
      const minB = b.variants.length > 0 ? Math.min(...b.variants.map((v) => Number(v.sellingPrice))) : 0;
      return minA - minB;
    });
    sortedProducts = sortedProducts.slice(skip, skip + pageSize);
  } else if (sortBy === "price_desc") {
    sortedProducts.sort((a, b) => {
      const maxA = a.variants.length > 0 ? Math.max(...a.variants.map((v) => Number(v.sellingPrice))) : 0;
      const maxB = b.variants.length > 0 ? Math.max(...b.variants.map((v) => Number(v.sellingPrice))) : 0;
      return maxB - maxA;
    });
    sortedProducts = sortedProducts.slice(skip, skip + pageSize);
  } else if (sortBy === "popular") {
    sortedProducts.sort((a: any, b: any) => {
      const popA = a.variants.reduce((s: number, v: any) => s + (v._count?.orderItems || 0), 0);
      const popB = b.variants.reduce((s: number, v: any) => s + (v._count?.orderItems || 0), 0);
      return popB - popA;
    });
    sortedProducts = sortedProducts.slice(skip, skip + pageSize);
  }

  return {
    products: sortedProducts,
    pagination: {
      total: totalCount,
      page,
      pageSize,
      totalPages: Math.ceil(totalCount / pageSize),
    },
  };
}

export async function getStorefrontProductBySlug(slug: string) {
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      category: true,
      images: { orderBy: { sortOrder: "asc" } },
      variants: {
        where: { isActive: true },
        orderBy: { sku: "asc" },
      },
    },
  });

  if (!product) {
    throw new NotFoundError("Product", slug);
  }

  return product;
}

/**
 * Dual-Key Order Tracking Lookup
 * Requires both orderNumber AND full 10-digit phone number.
 * Sequential brute force or last-4-digits guesses are rejected.
 */
export async function trackOrderDualKey(orderNumber: string, fullPhone: string) {
  const normalizedPhone = fullPhone.trim().replace(/\D/g, "");

  if (normalizedPhone.length !== 10) {
    throw new ValidationError(
      "Tracking security requirement: Please enter the full 10-digit phone number associated with your order."
    );
  }

  const order = await prisma.order.findFirst({
    where: {
      orderNumber: orderNumber.trim(),
      OR: [
        { shippingPhone: { endsWith: normalizedPhone } },
        { customer: { phone: { endsWith: normalizedPhone } } },
      ],
    },
    select: {
      orderNumber: true,
      status: true,
      paymentStatus: true,
      createdAt: true,
      dispatchedAt: true,
      deliveredAt: true,
      courierName: true,
      trackingNumber: true,
      trackingUrl: true,
      shippingCity: true,
      shippingState: true,
      items: {
        select: {
          quantity: true,
          variant: {
            select: {
              variantName: true,
              sku: true,
              product: { select: { name: true } },
            },
          },
        },
      },
    },
  });

  if (!order) {
    throw new NotFoundError(
      "Order not found or the provided phone number does not match order records"
    );
  }

  let liveTracking: Awaited<ReturnType<typeof trackDelhiveryShipment>> = null;
  if (
    order.trackingNumber &&
    order.courierName?.toLowerCase().includes("delhivery")
  ) {
    try {
      liveTracking = await trackDelhiveryShipment({
        waybill: order.trackingNumber,
        orderNumber: order.orderNumber,
      });
    } catch (err) {
      console.warn("[STOREFRONT TRACKING] Delhivery live fetch failed:", err);
    }
  }

  const timeline =
    liveTracking && liveTracking.scans.length > 0
      ? liveTracking.scans.map((scan) => ({
          status: scan.status,
          notes: [scan.location, scan.instructions].filter(Boolean).join(" • "),
          location: scan.location,
          timestamp: scan.timestamp,
        }))
      : [
          {
            status: "Order Placed",
            notes: "Your order has been received by Toyque.",
            timestamp: order.createdAt.toISOString(),
          },
          ...(order.dispatchedAt
            ? [
                {
                  status: "Dispatched",
                  notes: order.courierName
                    ? `Handed over to ${order.courierName}${order.trackingNumber ? ` (AWB: ${order.trackingNumber})` : ""}`
                    : "Your package is on its way.",
                  timestamp: order.dispatchedAt.toISOString(),
                },
              ]
            : []),
          ...(order.deliveredAt
            ? [
                {
                  status: "Delivered",
                  notes: "Package delivered successfully.",
                  timestamp: order.deliveredAt.toISOString(),
                },
              ]
            : []),
        ].reverse();

  return {
    ...order,
    expectedDeliveryDate: liveTracking?.expectedDeliveryDate || null,
    liveTracking,
    timeline,
    items: order.items.map((item) => ({
      quantity: item.quantity,
      description: `${item.variant.product.name} — ${item.variant.variantName}`,
      variant: item.variant,
    })),
  };
}

export async function getStorefrontCategories() {
  const categories = await prisma.productCategory.findMany({
    where: {
      isActive: true,
      products: { some: { isActive: true } },
    },
    orderBy: { sortOrder: "asc" },
    include: {
      _count: {
        select: { products: true },
      },
      products: {
        where: { isActive: true },
        take: 1,
        include: {
          images: {
            where: { isPrimary: true },
            take: 1,
          },
        },
      },
    },
  });

  return categories.map((cat) => ({
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    description: cat.description,
    productCount: cat._count.products,
    image: cat.products[0]?.images[0]?.imageUrl || "/products/catalog/placeholder.webp",
  }));
}

/**
 * Dedicated homepage showcase query that guarantees real, in-stock, active
 * products for every tab (Jewellery, Hair Accessories, Kids' Toys, Gift Sets)
 * plus a balanced multi-category mix for "All".
 */
export async function getHomepageShowcase() {
  const [earringsRes, braceletsRes, necklacesRes, ringsRes, hairRes, toysRes, setsRes] = await Promise.all([
    getStorefrontProducts({
      categorySlug: "earrings",
      inStockOnly: true,
      pageSize: 2,
      sortBy: "newest",
    }),
    getStorefrontProducts({
      categorySlug: "bracelets-bangles",
      inStockOnly: true,
      pageSize: 2,
      sortBy: "newest",
    }),
    getStorefrontProducts({
      categorySlug: "necklaces-pendants",
      inStockOnly: true,
      pageSize: 2,
      sortBy: "newest",
    }),
    getStorefrontProducts({
      categorySlug: "rings",
      inStockOnly: true,
      pageSize: 2,
      sortBy: "newest",
    }),
    getStorefrontProducts({
      categorySlug: "hair-accessories",
      inStockOnly: true,
      pageSize: 6,
      sortBy: "newest",
    }),
    getStorefrontProducts({
      categorySlug: "kids-toys",
      inStockOnly: true,
      pageSize: 6,
      sortBy: "newest",
    }),
    getStorefrontProducts({
      categorySlug: "sets-combos",
      inStockOnly: true,
      pageSize: 6,
      sortBy: "newest",
    }),
  ]);

  const mapItem = (p: any) => {
    const minVariant = p.variants?.[0];
    const totalStock =
      p.variants?.reduce(
        (sum: number, v: any) => sum + (v.availableQuantity || 0),
        0
      ) || 0;
    return {
      id: p.id,
      sku: minVariant?.sku || p.slug,
      name: p.name,
      price: minVariant ? Number(minVariant.sellingPrice) : 0,
      salePrice: minVariant?.mrp ? Number(minVariant.mrp) : null,
      availableQuantity: totalStock,
      category: p.category
        ? { name: p.category.name, slug: p.category.slug }
        : null,
      primaryImage: p.images?.[0]?.imageUrl || "/assets/hero-flatlay.jpg",
      secondaryImage:
        p.images?.[1]?.imageUrl || p.images?.[0]?.imageUrl || null,
    };
  };

  // Interleave bracelets, necklaces, rings, and earrings so the Jewellery tab showcases full variety
  const jewellery = [
    braceletsRes.products[0],
    necklacesRes.products[0],
    ringsRes.products[0],
    earringsRes.products[0],
    braceletsRes.products[1],
    necklacesRes.products[1],
  ]
    .filter(Boolean)
    .map(mapItem);

  const accessories = hairRes.products.map(mapItem);
  const toys = toysRes.products.map(mapItem);
  const sets = setsRes.products.map(mapItem);

  // Build a balanced "All" row picking 1 from each world so the default view showcases everything cleanly
  const allCandidates = [
    jewellery[0],
    accessories[0],
    toys[0],
    sets[0],
    jewellery[1],
    accessories[1],
    toys[1],
    sets[1],
  ].filter(Boolean);

  const seen = new Set<string>();
  const all = allCandidates.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });

  return {
    all,
    jewellery,
    accessories,
    toys,
    sets,
  };
}

export async function getStorefrontProductById(id: string) {
  const product = await prisma.product.findFirst({
    where: {
      OR: [{ id }, { slug: id }],
      isActive: true,
      deletedAt: null,
    },
    include: {
      category: true,
      images: { orderBy: { sortOrder: "asc" } },
      media: { orderBy: { sortOrder: "asc" } },
      compliance: true,
      shippingProfile: {
        select: {
          dispatchSlaHours: true,
          returnEligible: true,
          returnWindowDays: true,
          shippingEligible: true,
        },
      },
      faqs: {
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
      },
      attributeValues: {
        where: { attribute: { isVisibleOnStorefront: true } },
        include: {
          attribute: {
            select: {
              code: true,
              label: true,
              unit: true,
              displayOrder: true,
            },
          },
        },
        orderBy: { attribute: { displayOrder: "asc" } },
      },
      variants: {
        where: { isActive: true },
        orderBy: { sku: "asc" },
        select: {
          id: true,
          sku: true,
          variantName: true,
          color: true,
          sizeOrStyle: true,
          packCount: true,
          sellingPrice: true,
          promotionalPrice: true,
          mrp: true,
          availableQuantity: true,
          attributes: true,
        },
      },
    },
  });

  if (!product) {
    throw new NotFoundError("Product", id);
  }

  return product;
}

export async function getNewArrivals(limit = 8) {
  const { products } = await getStorefrontProducts({
    page: 1,
    pageSize: limit,
    sortBy: "newest",
  });
  return products;
}

export async function getBestSellers(limit = 8) {
  const { products } = await getStorefrontProducts({
    page: 1,
    pageSize: limit,
    sortBy: "popular",
  });
  return products;
}

export async function getStorefrontConfig() {
  const menuSetting = await prisma.businessSetting.findUnique({
    where: { key: "storefront_main_menu" },
    select: { value: true },
  });

  return {
    mainMenu: parseMainMenu(menuSetting?.value),
    announcement: {
      enabled: true,
      text: "Free shipping on orders over ₹999 across India | Safe, gentle & handcrafted",
      link: "/shop",
    },
    hero: {
      heading: "Whimsical Toys & Timeless Charms",
      subheading: "Thoughtfully curated toys, delicate hair accessories, and handcrafted jewellery for radiant childhood days.",
      ctaText: "Discover Catalogue",
      ctaLink: "/shop",
      desktopImage: "/products/catalog/category_toys.webp",
      mobileImage: "/products/catalog/category_toys.webp",
    },
    signature: {
      title: "Playful Charm & Gentle Touch",
      subtitle: "Safe, Eco-Conscious & Made to Cherish",
      description: "From open-ended wooden puzzles that ignite curiosity to tactile sensory playthings and educational games, Toyque brings warmth and joy to everyday childhood smiles.",
      ctaText: "Explore Kids' Toys",
      ctaLink: "/shop?category=kids-toys",
      image: "/products/catalog/RA-TY-01-cover.webp",
    },
    story: {
      heading: "Rooted in Wonder, Crafted with Love",
      text1: "Toyque was born with a singular passion: creating safe, joyful, and heirloom-quality finished goods for young families.",
      text2: "Every piece is thoughtfully designed without harmful toxins or sharp corners, blending natural textures with heartwarming aesthetics.",
      ctaText: "Learn More",
      ctaLink: "/about",
      image: "/products/catalog/brand_story.webp",
    },
    customDesign: {
      enabled: true,
      heading: "Concierge Gifting & Party Favours",
      description: "Planning a birthday party, return gifts, or special bespoke hampers? Chat directly with our curation concierge on WhatsApp.",
      whatsappNumber: "917338877619",
      whatsappMessage: "Hi Toyque, I would like to enquire about custom gifting / party hampers.",
    },
    instagram: {
      handle: "@toyque.store",
      url: "https://instagram.com/toyque.store",
      images: [
        "/products/catalog/insta_1.webp",
        "/products/catalog/insta_2.webp",
        "/products/catalog/insta_3.webp",
        "/products/catalog/insta_4.webp",
      ],
    },
    newsletter: {
      heading: "Join the Toyque Circle",
      subheading: "Receive early access to limited toy drops, festive play launches, and special community discounts.",
    },
  };
}

export type StorefrontOrderCreationInput = ValidatedStorefrontOrderInput;

export async function createStorefrontOrder(
  input: StorefrontOrderCreationInput,
  options?: { authenticatedUserId?: string }
) {
  const {
    customer: cInput,
    items,
    paymentMethod = "PREPAID",
    couponCode,
    giftWrap = false,
    giftMessage = null,
  } = input;

  const transactionalOptIn = Boolean(cInput.transactionalOptIn);
  const marketingOptIn = Boolean(cInput.marketingOptIn);

  const cleanPhone = cInput.phone.trim().replace(/\D/g, "");
  let customer = options?.authenticatedUserId
    ? await resolveOrCreateCustomerForUser(
        options.authenticatedUserId,
        cleanPhone
      )
    : await prisma.customer.findUnique({
        where: { phone: cleanPhone },
      });

  if (!customer) {
    customer = await prisma.customer.create({
      data: {
        fullName: cInput.fullName.trim(),
        phone: cleanPhone,
        email: cInput.email ? cInput.email.trim().toLowerCase() : null,
        transactionalOptIn,
        marketingOptIn,
        addresses: {
          create: {
            recipientName: cInput.fullName.trim(),
            phone: cleanPhone,
            line1: cInput.line1.trim(),
            line2: cInput.line2?.trim() || null,
            city: cInput.city.trim(),
            state: cInput.state.trim(),
            pincode: cInput.pincode.trim(),
            isDefault: true,
          },
        },
        consentHistory: {
          create: [
            {
              consentType: "TRANSACTIONAL_WHATSAPP",
              action: transactionalOptIn ? "GRANTED" : "REVOKED",
              source: "STOREFRONT_CHECKOUT",
            },
            {
              consentType: "MARKETING_WHATSAPP",
              action: marketingOptIn ? "GRANTED" : "REVOKED",
              source: "STOREFRONT_CHECKOUT",
            },
          ],
        },
      },
    });
  }

  // Resolve variants safely from variantId, productId, or SKU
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
      sellingPrice: true,
      product: { select: { gstRate: true, gstIncluded: true } },
    },
  });
  const freeThreshold = 999;
  const standardCharge = 70;
  const computedSubtotal = resolvedItems.reduce((sum, item) => {
    const variant = resolvedVariants.find((v) => v.id === item.variantId);
    return sum + (variant ? Number(variant.sellingPrice) * item.quantity : 0);
  }, 0);

  // Strict authoritative server-side promotion & coupon evaluation
  const promoEval = await evaluatePromotions({
    items: resolvedItems.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
    couponCode: couponCode?.trim() || null,
    userId: options?.authenticatedUserId ?? null,
    customerId: customer.id,
    shippingState: cInput.state.trim(),
    shippingPincode: cInput.pincode.trim(),
  });

  if (couponCode && couponCode.trim() && !promoEval.valid) {
    throw new ValidationError(promoEval.error || "Invalid or ineligible coupon code.");
  }

  const discountAmount = promoEval.discountAmount;
  const validatedCouponCode = promoEval.appliedPromotions[0]?.code ?? null;
  const taxAmount = promoEval.taxAmount;
  const shippingAmount = promoEval.shippingFee;

  if (paymentMethod === "COD") {
    throw new ValidationError("Cash on Delivery is not available.");
  }

  const isCod = false;
  const order = await createOrder({
    channel: OrderChannel.WEBSITE_DIRECT,
    customerId: customer.id,
    items: resolvedItems,
    shippingAddress: {
      recipientName: cInput.fullName.trim(),
      phone: cleanPhone,
      line1: cInput.line1.trim(),
      line2: cInput.line2?.trim() || null,
      city: cInput.city.trim(),
      state: cInput.state.trim(),
      pincode: cInput.pincode.trim(),
    },
    discountAmount,
    shippingAmount,
    taxAmount,
    couponCode: validatedCouponCode,
    giftWrap: Boolean(giftWrap),
    giftWrapFee: giftWrap ? GIFT_WRAP_FEE : 0,
    giftMessage: giftMessage?.trim() || null,
    isCod,
  });

  // Record transaction-safe PENDING_PAYMENT redemption(s) & immutable OrderDiscountDetail snapshots
  if (promoEval.appliedPromotions.length > 0) {
    await prisma.$transaction(async (tx) => {
      for (const appliedPromo of promoEval.appliedPromotions) {
        await createPendingRedemptionInTx(tx, {
          couponId: appliedPromo.promotionId,
          orderId: order.id,
          customerId: customer.id,
          discountResult: appliedPromo,
          grossOrderValue: Number(order.subtotalAmount),
          netOrderValue: Number(order.totalAmount),
          isFirstOrder: customer.totalOrders === 0,
        });
      }
    });
  }

  let paymentIntent: Awaited<ReturnType<typeof createPaymentIntent>> | null = null;
  if (!isCod) {
    const provider =
      process.env.PAYMENT_GATEWAY_PROVIDER === "CASHFREE"
        ? "CASHFREE"
        : process.env.PAYMENT_GATEWAY_PROVIDER === "PHONEPE"
          ? "PHONEPE"
          : "RAZORPAY";
    paymentIntent = await createPaymentIntent({
      orderId: order.id,
      provider,
    });
  }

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

export async function subscribeNewsletter(email: string) {
  const normalized = email.toLowerCase().trim();
  const existing = await prisma.customer.findFirst({
    where: { email: normalized },
  });

  if (existing) {
    if (!existing.marketingOptIn) {
      await prisma.customer.update({
        where: { id: existing.id },
        data: { marketingOptIn: true },
      });
      await prisma.customerConsentHistory.create({
        data: {
          customerId: existing.id,
          consentType: "MARKETING_WHATSAPP",
          action: "GRANTED",
          source: "CUSTOMER_PORTAL",
        },
      });
    }
  } else {
    await prisma.customer.create({
      data: {
        fullName: normalized.split("@")[0],
        email: normalized,
        phone: `NEWSLETTER_${Date.now()}`,
        marketingOptIn: true,
        consentHistory: {
          create: {
            consentType: "MARKETING_WHATSAPP",
            action: "GRANTED",
            source: "CUSTOMER_PORTAL",
          },
        },
      },
    });
  }
  return { success: true, message: "Thank you for subscribing to Toyque!" };
}
