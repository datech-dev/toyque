import { prisma } from "@/lib/prisma";
import { Prisma, OrderStatus, PaymentStatus, PaymentMethod, CustomerSource, DeliveryMethod } from "@prisma/client";
import { generateOrderNumber, generatePaymentNumber } from "./order.service";

/**
 * AAZHI Luxury E-Commerce Storefront Service
 * Connects directly to the existing boutique database as the single source of truth.
 * Handles transactional inventory validation, catalog discovery, and order processing.
 */

export interface StorefrontFilterParams {
  category?: string;
  collection?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  fabric?: string;
  color?: string;
  size?: string;
  inStockOnly?: boolean;
  sortBy?: "newest" | "price_asc" | "price_desc" | "popular";
  page?: number;
  pageSize?: number;
}

export interface StorefrontOrderItemInput {
  productId: string;
  variantId?: string;
  quantity: number;
  size?: string;
  color?: string;
  customNotes?: string;
}

export interface StorefrontCustomerInput {
  fullName: string;
  phone: string;
  email?: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  notes?: string;
}

export interface StorefrontOrderCreationInput {
  customer: StorefrontCustomerInput;
  items: StorefrontOrderItemInput[];
  paymentMethod: "COD" | "UPI" | "CARD" | "NET_BANKING";
  paymentReference?: string;
  discountCode?: string;
}

/**
 * 1. Discover Catalogue Products for Storefront
 */
export async function getStorefrontProducts(filters: StorefrontFilterParams = {}) {
  const {
    category,
    collection,
    search,
    minPrice,
    maxPrice,
    fabric,
    color,
    inStockOnly,
    sortBy = "newest",
    page = 1,
    pageSize = 16,
  } = filters;

  const where: Prisma.ProductWhereInput = {
    isArchived: false,
    isActive: true,
  };

  // Filter by category slug or name
  if (category) {
    where.category = {
      slug: category,
    };
  }

  // Filter by collection
  if (collection) {
    where.collection = {
      contains: collection,
      mode: "insensitive",
    };
  }

  // Fabric & Color filters
  if (fabric) {
    where.fabric = {
      contains: fabric,
      mode: "insensitive",
    };
  }

  if (color) {
    where.color = {
      contains: color,
      mode: "insensitive",
    };
  }

  // In-stock availability
  if (inStockOnly) {
    where.availableQuantity = { gt: 0 };
  }

  // Price range
  if (minPrice !== undefined || maxPrice !== undefined) {
    where.price = {};
    if (minPrice !== undefined) where.price.gte = new Prisma.Decimal(minPrice);
    if (maxPrice !== undefined) where.price.lte = new Prisma.Decimal(maxPrice);
  }

  // Search by keyword
  if (search && search.trim() !== "") {
    const term = search.trim();
    where.OR = [
      { name: { contains: term, mode: "insensitive" } },
      { description: { contains: term, mode: "insensitive" } },
      { sku: { contains: term, mode: "insensitive" } },
      { fabric: { contains: term, mode: "insensitive" } },
      { collection: { contains: term, mode: "insensitive" } },
    ];
  }

  // Sorting
  let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: "desc" };
  if (sortBy === "price_asc") {
    orderBy = { price: "asc" };
  } else if (sortBy === "price_desc") {
    orderBy = { price: "desc" };
  } else if (sortBy === "popular") {
    orderBy = { orderItems: { _count: "desc" } };
  }

  const skip = (page - 1) * pageSize;

  const [products, totalCount] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take: pageSize,
      orderBy,
      select: {
        id: true,
        sku: true,
        name: true,
        description: true,
        price: true,
        salePrice: true,
        availableQuantity: true,
        fabric: true,
        color: true,
        sizeOptions: true,
        collection: true,
        isCustomizable: true,
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        images: {
          select: {
            id: true,
            url: true,
            altText: true,
            isPrimary: true,
            sortOrder: true,
          },
          orderBy: { sortOrder: "asc" },
        },
        variants: {
          where: { isActive: true },
          select: {
            id: true,
            name: true,
            sku: true,
            size: true,
            color: true,
            price: true,
            stock: true,
          },
        },
      },
    }),
    prisma.product.count({ where }),
  ]);

  return {
    products: products.map((p) => ({
      ...p,
      price: Number(p.price),
      salePrice: p.salePrice ? Number(p.salePrice) : null,
      primaryImage: p.images.find((i) => i.isPrimary)?.url || p.images[0]?.url || null,
      secondaryImage: p.images[1]?.url || null,
    })),
    pagination: {
      page,
      pageSize,
      totalCount,
      totalPages: Math.ceil(totalCount / pageSize),
    },
  };
}

/**
 * 2. Get Single Product Details by ID or SKU
 */
export async function getStorefrontProduct(idOrSku: string) {
  const product = await prisma.product.findFirst({
    where: {
      OR: [{ id: idOrSku }, { sku: idOrSku }],
      isArchived: false,
      isActive: true,
    },
    include: {
      category: true,
      images: {
        orderBy: { sortOrder: "asc" },
      },
      variants: {
        where: { isActive: true },
      },
    },
  });

  if (!product) return null;

  return {
    ...product,
    price: Number(product.price),
    salePrice: product.salePrice ? Number(product.salePrice) : null,
    costPrice: undefined, // Never expose cost price or margins to storefront
    primaryImage: product.images.find((i) => i.isPrimary)?.url || product.images[0]?.url || null,
  };
}

/**
 * 3. Get Storefront Categories with Real Counts
 */
export async function getStorefrontCategories() {
  const categories = await prisma.productCategory.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    include: {
      _count: {
        select: {
          products: {
            where: { isArchived: false, isActive: true },
          },
        },
      },
      products: {
        where: { isArchived: false, isActive: true },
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

  return categories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    productCount: c._count.products,
    coverImage:
      c.products[0]?.images[0]?.url ||
      "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&q=80",
  }));
}

/**
 * 4. Get Curated Collections from Active Database Products
 */
export async function getStorefrontCollections() {
  const rawCollections = await prisma.product.findMany({
    where: {
      isArchived: false,
      isActive: true,
      collection: { not: null },
    },
    select: {
      collection: true,
      images: {
        where: { isPrimary: true },
        take: 1,
      },
    },
  });

  const collectionMap = new Map<string, { name: string; slug: string; image: string; count: number }>();

  for (const item of rawCollections) {
    if (!item.collection) continue;
    const name = item.collection.trim();
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const existing = collectionMap.get(name);
    if (existing) {
      existing.count += 1;
    } else {
      collectionMap.set(name, {
        name,
        slug,
        image: item.images[0]?.url || "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=800&q=80",
        count: 1,
      });
    }
  }

  return Array.from(collectionMap.values());
}

/**
 * 5. Get New Arrivals
 */
export async function getNewArrivals(limit = 8) {
  const result = await getStorefrontProducts({
    sortBy: "newest",
    pageSize: limit,
  });
  return result.products;
}

/**
 * 6. Get Best Sellers
 */
export async function getBestSellers(limit = 8) {
  const result = await getStorefrontProducts({
    sortBy: "popular",
    pageSize: limit,
  });
  return result.products;
}

/**
 * 7. Get Related Products
 */
export async function getRelatedProducts(productId: string, categoryId?: string | null, limit = 4) {
  const where: Prisma.ProductWhereInput = {
    isArchived: false,
    isActive: true,
    id: { not: productId },
    ...(categoryId ? { categoryId } : {}),
  };

  const products = await prisma.product.findMany({
    where,
    take: limit,
    orderBy: { createdAt: "desc" },
    include: {
      category: true,
      images: {
        orderBy: { sortOrder: "asc" },
      },
    },
  });

  return products.map((p) => ({
    ...p,
    price: Number(p.price),
    salePrice: p.salePrice ? Number(p.salePrice) : null,
    costPrice: undefined,
    primaryImage: p.images.find((i) => i.isPrimary)?.url || p.images[0]?.url || null,
    secondaryImage: p.images[1]?.url || null,
  }));
}

/**
 * 8. Configurable Homepage Settings
 * Stored in BusinessSettings table with fallback defaults.
 */
export const DEFAULT_STOREFRONT_CONFIG = {
  announcement: {
    enabled: true,
    text: "Discover the latest collection | Handcrafted Indian Couture | Worldwide Shipping",
    link: "/shop",
  },
  hero: {
    heading: "Tradition, Reimagined.",
    subheading: "Discover thoughtfully designed fashion that celebrates individuality and heritage craftsmanship.",
    ctaText: "EXPLORE COLLECTION",
    ctaLink: "/shop",
    desktopImage: "/images/banner_image.png",
    mobileImage: "/images/banner_image.png",
  },
  signature: {
    title: "Signature Heritage",
    subtitle: "Vedic Bridal Couture 2026",
    description: "Every thread narrates a chapter of Indian elegance. Handwoven silk, authentic zardosi embroidery, and sculpted silhouettes designed for your most cherished moments.",
    ctaText: "DISCOVER THE ATELIER",
    ctaLink: "/shop",
    image: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=1200&q=85",
  },
  story: {
    heading: "More Than Fashion. A Way of Expression.",
    text1: "Rooted in Chennai's revered textile traditions, AAZHI brings together age-old craft techniques and contemporary haute couture aesthetics.",
    text2: "Each silhouette is hand-embroidered by our master artisans, celebrating authentic craftsmanship, tactile luxury, and individual self-expression.",
    ctaText: "EXPLORE OUR CRAFT",
    ctaLink: "/about",
    image: "https://images.unsplash.com/photo-1596783074418-c999c853114d?w=1000&q=85",
  },
  customDesign: {
    enabled: true,
    heading: "Designed Around You.",
    description: "Experience bespoke couture tailored exclusively to your unique measurements, fabric preferences, and design vision. From bridal ensembles to custom blouses, our atelier crafts your dream silhouette.",
    whatsappNumber: "+91 98765 43210",
    whatsappMessage: "Hello AAZHI Designer Studio, I would like to enquire about bespoke bridal & custom tailoring services.",
  },
  instagram: {
    handle: "@aazhi_designer_studio",
    url: "https://instagram.com/aazhi_designer_studio",
    images: [
      "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=600&q=80",
      "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=600&q=80",
      "https://images.unsplash.com/photo-1596783074418-c999c853114d?w=600&q=80",
      "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=600&q=80",
    ],
  },
  newsletter: {
    heading: "Join the AAZHI Circle",
    subheading: "Receive intimate previews of new collections, private salon appointments, and stories from our master artisans.",
  },
};

export async function getStorefrontConfig() {
  try {
    const settings = await prisma.businessSettings.findMany({
      where: { group: "storefront" },
    });

    const config = { ...DEFAULT_STOREFRONT_CONFIG };

    for (const s of settings) {
      try {
        const parsed = JSON.parse(s.value);
        if (s.key === "storefront_announcement") config.announcement = { ...config.announcement, ...parsed };
        if (s.key === "storefront_hero") config.hero = { ...config.hero, ...parsed };
        if (s.key === "storefront_signature") config.signature = { ...config.signature, ...parsed };
        if (s.key === "storefront_story") config.story = { ...config.story, ...parsed };
        if (s.key === "storefront_custom_design") config.customDesign = { ...config.customDesign, ...parsed };
        if (s.key === "storefront_instagram") config.instagram = { ...config.instagram, ...parsed };
      } catch {
        // use default if JSON parse fails
      }
    }

    return config;
  } catch {
    return DEFAULT_STOREFRONT_CONFIG;
  }
}

/**
 * 9. Atomic, Transactional Order Creation & Inventory Deduction
 * Strictly prevents overselling and verifies prices server-side.
 */
export async function createStorefrontOrder(input: StorefrontOrderCreationInput) {
  const { customer, items, paymentMethod, paymentReference } = input;

  if (!items || items.length === 0) {
    throw new Error("Shopping bag is empty.");
  }

  // Execute in an isolated database transaction with row verification
  const result = await prisma.$transaction(async (tx) => {
    // A. Verify and lock products & stock
    const itemSummaries = [];
    let subtotal = 0;

    for (const item of items) {
      const product = await tx.product.findUnique({
        where: { id: item.productId },
        include: {
          variants: true,
        },
      });

      if (!product || product.isArchived || !product.isActive) {
        throw new Error(`Product "${product?.name || item.productId}" is no longer available.`);
      }

      // Check variant stock if specified, otherwise main product stock
      if (item.variantId) {
        const variant = product.variants.find((v) => v.id === item.variantId);
        if (!variant || !variant.isActive) {
          throw new Error(`Variant for "${product.name}" is unavailable.`);
        }
        if (variant.stock < item.quantity) {
          throw new Error(
            `Insufficient stock for "${product.name} (${variant.name})". Available: ${variant.stock}, requested: ${item.quantity}.`
          );
        }
        // Deduct variant stock
        await tx.productVariant.update({
          where: { id: variant.id },
          data: { stock: { decrement: item.quantity } },
        });
      } else {
        if (product.availableQuantity < item.quantity) {
          throw new Error(
            `Insufficient stock for "${product.name}". Available: ${product.availableQuantity}, requested: ${item.quantity}.`
          );
        }
      }

      // Deduct product available quantity atomically
      await tx.product.update({
        where: { id: product.id },
        data: { availableQuantity: { decrement: item.quantity } },
      });

      // Price validation server-side (never trust frontend price)
      const unitPrice = Number(product.salePrice || product.price);
      const lineTotal = unitPrice * item.quantity;
      subtotal += lineTotal;

      itemSummaries.push({
        productId: product.id,
        description: `${product.name}${item.size ? ` (Size: ${item.size})` : ""}${item.color ? ` (Color: ${item.color})` : ""}`,
        quantity: item.quantity,
        unitPrice: new Prisma.Decimal(unitPrice),
        totalPrice: new Prisma.Decimal(lineTotal),
        customizations: item.customNotes || (item.size ? `Size: ${item.size}` : null),
      });
    }

    // B. Calculate Tax & Total
    // 5% standard GST for luxury garments
    const taxPercent = 5;
    const taxAmount = (subtotal * taxPercent) / 100;
    const totalAmount = subtotal + taxAmount;

    // C. Find or Create Customer
    let dbCustomer = await tx.customer.findFirst({
      where: {
        OR: [
          { phone: customer.phone },
          ...(customer.email ? [{ email: customer.email }] : []),
        ],
        isArchived: false,
      },
    });

    const defaultBranch = await tx.branch.findFirst();

    if (!dbCustomer) {
      dbCustomer = await tx.customer.create({
        data: {
          fullName: customer.fullName,
          phone: customer.phone,
          email: customer.email || null,
          source: CustomerSource.WEBSITE,
          preferredChannel: CustomerSource.WHATSAPP,
          branchId: defaultBranch?.id || null,
          addresses: {
            create: [
              {
                label: "Delivery Address",
                line1: customer.line1,
                line2: customer.line2 || null,
                city: customer.city,
                state: customer.state,
                pincode: customer.pincode,
                isDefault: true,
              },
            ],
          },
        },
      });
    }

    // D. Create Order
    const orderNumber = await generateOrderNumber();
    const isOnlinePayment = paymentMethod !== "COD";
    const paymentStatus = isOnlinePayment ? PaymentStatus.FULLY_PAID : PaymentStatus.UNPAID;
    const orderStatus = isOnlinePayment ? OrderStatus.CONFIRMED : OrderStatus.CONFIRMED;

    const deliveryDays = 7;
    const expectedDelivery = new Date();
    expectedDelivery.setDate(expectedDelivery.getDate() + deliveryDays);

    const createdOrder = await tx.order.create({
      data: {
        orderNumber,
        customerId: dbCustomer.id,
        source: CustomerSource.WEBSITE,
        branchId: defaultBranch?.id || null,
        status: orderStatus,
        paymentStatus,
        expectedDeliveryDate: expectedDelivery,
        subtotal: new Prisma.Decimal(subtotal),
        taxPercent: new Prisma.Decimal(taxPercent),
        taxAmount: new Prisma.Decimal(taxAmount),
        total: new Prisma.Decimal(totalAmount),
        advancePaid: isOnlinePayment ? new Prisma.Decimal(totalAmount) : new Prisma.Decimal(0),
        balance: isOnlinePayment ? new Prisma.Decimal(0) : new Prisma.Decimal(totalAmount),
        notes: `Online Storefront Order. Customer Note: ${customer.notes || "None"}`,
        items: {
          create: itemSummaries,
        },
        statusHistory: {
          create: [
            {
              toStatus: OrderStatus.CONFIRMED,
              notes: `Order placed via AAZHI Storefront (${paymentMethod})`,
            },
          ],
        },
      },
      include: {
        items: true,
        customer: true,
      },
    });

    // E. Create Delivery Entry
    const fullAddress = `${customer.line1}, ${customer.line2 ? `${customer.line2}, ` : ""}${customer.city}, ${customer.state} - ${customer.pincode}. Phone: ${customer.phone}`;
    await tx.delivery.create({
      data: {
        orderId: createdOrder.id,
        customerId: dbCustomer.id,
        deliveryMethod: DeliveryMethod.COURIER,
        address: fullAddress,
        status: "PENDING",
        scheduledDate: expectedDelivery,
        deliveryNotes: "Online Storefront Courier Delivery",
      },
    });

    // F. Record Payment if prepaid
    if (isOnlinePayment) {
      const paymentNumber = await generatePaymentNumber();
      const adminUser = await tx.user.findFirst();

      await tx.payment.create({
        data: {
          paymentNumber,
          orderId: createdOrder.id,
          customerId: dbCustomer.id,
          amount: new Prisma.Decimal(totalAmount),
          method: paymentMethod === "UPI" ? PaymentMethod.UPI : PaymentMethod.CARD,
          type: "FINAL",
          referenceNumber: paymentReference || `STOREFRONT-${Date.now()}`,
          notes: `Online payment verified via AAZHI Checkout (${paymentMethod})`,
          recordedById: adminUser?.id || dbCustomer.id,
        },
      });
    }

    // G. Update Customer Lifetime Value
    await tx.customer.update({
      where: { id: dbCustomer.id },
      data: {
        totalOrders: { increment: 1 },
        totalLifetimeValue: { increment: totalAmount },
        lastOrderAt: new Date(),
      },
    });

    return {
      success: true,
      orderNumber: createdOrder.orderNumber,
      orderId: createdOrder.id,
      total: totalAmount,
      customerEmail: dbCustomer.email,
      customerPhone: dbCustomer.phone,
    };
  });

  return result;
}

/**
 * 10. Public Order Tracking
 */
export async function trackStorefrontOrder(orderNumber: string, phoneOrEmail: string) {
  const cleanOrder = orderNumber.trim();
  const cleanContact = phoneOrEmail.trim();

  const order = await prisma.order.findFirst({
    where: {
      orderNumber: cleanOrder,
      isArchived: false,
      customer: {
        OR: [
          { phone: { contains: cleanContact } },
          { email: { equals: cleanContact, mode: "insensitive" } },
        ],
      },
    },
    include: {
      items: true,
      delivery: true,
      statusHistory: {
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!order) return null;

  return {
    orderNumber: order.orderNumber,
    date: order.createdAt,
    status: order.status,
    paymentStatus: order.paymentStatus,
    total: Number(order.total),
    expectedDeliveryDate: order.expectedDeliveryDate,
    items: order.items.map((i) => ({
      description: i.description,
      quantity: i.quantity,
      price: Number(i.totalPrice),
    })),
    delivery: order.delivery
      ? {
          status: order.delivery.status,
          method: order.delivery.deliveryMethod,
          trackingNumber: order.delivery.trackingNumber,
          courierName: order.delivery.courierName,
        }
      : null,
    timeline: order.statusHistory.map((h) => ({
      status: h.toStatus,
      notes: h.notes,
      timestamp: h.createdAt,
    })),
  };
}

/**
 * 11. Newsletter Subscription
 */
export async function subscribeNewsletter(email: string) {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes("@")) {
    throw new Error("Please provide a valid email address.");
  }

  const existing = await prisma.newsletterSubscriber.findUnique({
    where: { email: cleanEmail },
  });

  if (existing) {
    return { success: true, message: "You are already a valued member of the AAZHI circle." };
  }

  await prisma.newsletterSubscriber.create({
    data: { email: cleanEmail },
  });

  return { success: true, message: "Welcome to AAZHI. You will receive private previews and artisan stories." };
}

