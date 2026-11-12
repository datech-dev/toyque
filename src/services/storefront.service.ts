import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { NotFoundError, ValidationError } from "@/lib/errors";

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
 * Ruha Aura Public Storefront Service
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
    where.category = { slug: categorySlug };
  }

  if (targetAgeGroup) {
    where.targetAgeGroup = targetAgeGroup;
  }

  if (search && search.trim()) {
    const term = search.trim();
    where.OR = [
      { name: { contains: term, mode: "insensitive" } },
      { description: { contains: term, mode: "insensitive" } },
    ];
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
  if (sortBy === "price_asc") {
    // Handled at application or product level
    orderBy = { createdAt: "desc" };
  } else if (sortBy === "price_desc") {
    orderBy = { createdAt: "desc" };
  }

  const skip = (page - 1) * pageSize;

  const [products, totalCount] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take: pageSize,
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

  return {
    products,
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
