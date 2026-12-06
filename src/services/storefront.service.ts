import { prisma } from "@/lib/prisma";
import { parseMainMenu } from "@/lib/storefront-menu";
import { Prisma, OrderChannel } from "@prisma/client";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { createOrder } from "./order.service";
import { getInstagramAccountMetrics } from "./instagram.service";
import { buildProductSearchWhere, scoreProductSearchMatch } from "@/lib/storefront-search";

export interface StorefrontFilterParams {
  categorySlug?: string;
  targetAgeGroup?: string;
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

  // When searching with default relevance/newest order, fetch matches and rank by relevance before slicing
  const useRelevanceRanking = Boolean(searchTerm) && sortBy === "newest";

  const [products, totalCount] = await Promise.all([
    prisma.product.findMany({
      where,
      skip: useRelevanceRanking ? 0 : skip,
      take: useRelevanceRanking ? 200 : pageSize,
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
          },
        },
      },
    }),
    prisma.product.count({ where }),
  ]);

  // Handle client-friendly sorting or search relevance ranking when requested
  let sortedProducts = [...products];
  if (useRelevanceRanking) {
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
  } else if (sortBy === "price_desc") {
    sortedProducts.sort((a, b) => {
      const maxA = a.variants.length > 0 ? Math.max(...a.variants.map((v) => Number(v.sellingPrice))) : 0;
      const maxB = b.variants.length > 0 ? Math.max(...b.variants.map((v) => Number(v.sellingPrice))) : 0;
      return maxB - maxA;
    });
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

  return order;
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
    },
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
      text: "Free shipping on orders over ₹499 across India | Safe, gentle & handcrafted",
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
      title: "Artisanal Charm & Gentle Touch",
      subtitle: "Safe, Eco-Conscious & Made to Cherish",
      description: "From open-ended wooden puzzles that ignite curiosity to gentle floral hair bows and hypoallergenic silver jewellery, Toyque brings warmth and elegance to everyday smiles.",
      ctaText: "Explore Hair Accessories",
      ctaLink: "/shop?category=hair-accessories",
      image: "/products/catalog/category_accessories.webp",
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
      whatsappNumber: "919876543210",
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
      subheading: "Receive early access to limited toy drops, festive accessory launches, and special community discounts.",
    },
  };
}

export interface StorefrontOrderCreationInput {
  customer: {
    fullName: string;
    phone: string;
    email?: string | null;
    line1: string;
    line2?: string | null;
    city: string;
    state: string;
    pincode: string;
    transactionalOptIn?: boolean;
    marketingOptIn?: boolean;
  };
  items: {
    variantId?: string;
    productId?: string;
    sku?: string;
    quantity: number;
  }[];
  paymentMethod?: "PREPAID" | "COD" | "UPI" | "CARD";
  discountAmount?: number;
}

export async function createStorefrontOrder(input: StorefrontOrderCreationInput) {
  const { customer: cInput, items, paymentMethod = "PREPAID", discountAmount = 0 } = input;

  const cleanPhone = cInput.phone.trim().replace(/\D/g, "");
  let customer = await prisma.customer.findUnique({
    where: { phone: cleanPhone },
  });

  if (!customer) {
    customer = await prisma.customer.create({
      data: {
        fullName: cInput.fullName.trim(),
        phone: cleanPhone,
        email: cInput.email ? cInput.email.trim().toLowerCase() : null,
        transactionalOptIn: cInput.transactionalOptIn !== false,
        marketingOptIn: !!cInput.marketingOptIn,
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
              action: cInput.transactionalOptIn !== false ? "GRANTED" : "REVOKED",
              source: "STOREFRONT_CHECKOUT",
            },
            {
              consentType: "MARKETING_WHATSAPP",
              action: cInput.marketingOptIn ? "GRANTED" : "REVOKED",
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

  const [thresholdSetting, chargeSetting, resolvedVariants] = await Promise.all([
    prisma.businessSetting.findUnique({ where: { key: "free_shipping_threshold" } }),
    prisma.businessSetting.findUnique({ where: { key: "standard_shipping_charge" } }),
    prisma.productVariant.findMany({
      where: { id: { in: resolvedItems.map((i) => i.variantId) } },
      select: { id: true, sellingPrice: true },
    }),
  ]);
  const freeThreshold = Number(thresholdSetting?.value ?? 499);
  const standardCharge = Number(chargeSetting?.value ?? 50);
  const computedSubtotal = resolvedItems.reduce((sum, item) => {
    const variant = resolvedVariants.find((v) => v.id === item.variantId);
    return sum + (variant ? Number(variant.sellingPrice) * item.quantity : 0);
  }, 0);
  const netSubtotal = Math.max(0, computedSubtotal - discountAmount);
  const shippingAmount =
    netSubtotal >= freeThreshold || netSubtotal === 0 ? 0 : standardCharge;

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
    isCod: paymentMethod === "COD",
  });

  return {
    success: true,
    orderId: order.id,
    orderNumber: order.orderNumber,
    paymentStatus: order.paymentStatus,
    status: order.status,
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
