import { prisma } from "@/lib/prisma";
import { PimProductStatus, Prisma } from "@prisma/client";
import {
  ProductCreateInput,
  ProductUpdateInput,
  ProductSearchInput,
} from "@/lib/validations/product";
import { logAudit } from "./audit.service";
import { generateUniqueSku, getNextSequentialSku } from "./barcode.service";
import { ACTIVE_MASTER_PRODUCT_WHERE } from "@/lib/pim/catalog-scope";

/**
 * Product & Variant Catalog Service for Toyque (Finished Goods)
 */

export async function createCategory(name: string, description?: string) {
  const cleanName = name.trim();
  const slug = cleanName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  const existing = await prisma.productCategory.findFirst({
    where: {
      OR: [
        { name: { equals: cleanName, mode: "insensitive" } },
        { slug },
      ],
    },
  });

  if (existing) {
    return existing;
  }

  const count = await prisma.productCategory.count();
  return await prisma.productCategory.create({
    data: {
      name: cleanName,
      slug,
      description: description || null,
      sortOrder: count,
      isActive: true,
    },
  });
}

export async function getProducts(
  query: Partial<ProductSearchInput> & { includeNonActive?: boolean } = {}
) {
  const {
    search,
    categoryId,
    targetAgeGroup,
    status = "all",
    stockStatus = "all",
    includeNonActive = false,
    page = 1,
    pageSize = 20,
    sortBy = "createdAt",
    sortOrder = "desc",
  } = query;

  const baseVisibilityWhere: Prisma.ProductWhereInput =
    status && status !== "all"
      ? {
          status: status as PimProductStatus,
          ...(status === "ARCHIVED" ? {} : { deletedAt: null }),
        }
      : includeNonActive
        ? {
            deletedAt: null,
            status: { not: PimProductStatus.ARCHIVED },
          }
        : ACTIVE_MASTER_PRODUCT_WHERE;

  const where: Prisma.ProductWhereInput = {
    ...baseVisibilityWhere,
    ...(categoryId ? { categoryId } : {}),
    ...(targetAgeGroup ? { targetAgeGroup: { contains: targetAgeGroup, mode: "insensitive" } } : {}),
  };

  if (search && search.trim() !== "") {
    const term = search.trim();
    where.OR = [
      { name: { contains: term, mode: "insensitive" } },
      { description: { contains: term, mode: "insensitive" } },
      { material: { contains: term, mode: "insensitive" } },
      {
        variants: {
          some: {
            OR: [
              { sku: { contains: term, mode: "insensitive" } },
              { variantName: { contains: term, mode: "insensitive" } },
              { barcode: { contains: term } },
              { color: { contains: term, mode: "insensitive" } },
            ],
          },
        },
      },
    ];
  }

  // Stock status filter based on variant available quantities
  if (stockStatus === "in_stock") {
    where.variants = { some: { availableQuantity: { gt: 0 } } };
  } else if (stockStatus === "out_of_stock") {
    where.variants = { every: { availableQuantity: { equals: 0 } } };
  } else if (stockStatus === "low_stock") {
    where.variants = { some: { availableQuantity: { gt: 0, lte: 5 } } };
  }

  const skip = (page - 1) * pageSize;
  const safeSortBy = (sortBy as string) === "name" ? "name" : "createdAt";
  const safeSortOrder = sortOrder === "asc" ? "asc" : "desc";

  const [products, totalCount] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { [safeSortBy]: safeSortOrder },
      include: {
        category: true,
        images: {
          orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        },
        variants: {
          orderBy: { sellingPrice: "asc" },
        },
      },
    }),
    prisma.product.count({ where }),
  ]);

  return {
    products,
    pagination: {
      page,
      pageSize,
      totalCount,
      totalPages: Math.ceil(totalCount / pageSize),
    },
  };
}

export async function getProductById(id: string) {
  return await prisma.product.findUnique({
    where: { id },
    include: {
      category: true,
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
      },
      variants: {
        orderBy: { sellingPrice: "asc" },
      },
    },
  });
}

export async function getCategories() {
  return await prisma.productCategory.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    include: {
      _count: {
        select: {
          products: {
            where: { isActive: true },
          },
        },
      },
    },
  });
}

export async function createProduct(data: ProductCreateInput, actorId?: string) {
  const { name, slug, categoryId, description, material, dimensions, targetAgeGroup, images, variants } = data;
  const productSlug = (slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-")).toLowerCase();

  const category = await prisma.productCategory.findUnique({ where: { id: categoryId } });
  const categorySlug = category?.slug || "general";

  let variantCreateData: any;
  if (variants && variants.length > 0) {
    const totalCount = variants.length;
    const variantItems = [];
    for (let idx = 0; idx < variants.length; idx++) {
      const v = variants[idx];
      let skuUpper = v.sku?.trim().toUpperCase();
      if (!skuUpper) {
        skuUpper = await getNextSequentialSku(categorySlug, idx, totalCount);
      }
      const barcodeVal = v.barcode?.trim() || skuUpper;
      variantItems.push({
        sku: skuUpper,
        variantName: v.variantName || "Standard",
        color: v.color || null,
        sizeOrStyle: v.sizeOrStyle || null,
        packCount: v.packCount || 1,
        costPrice: v.costPrice ?? 0,
        sellingPrice: v.sellingPrice ?? 0,
        bulkPrice: v.bulkPrice !== undefined && v.bulkPrice !== null && v.bulkPrice > 0 ? v.bulkPrice : null,
        bulkMoq: v.bulkMoq && v.bulkMoq > 0 ? v.bulkMoq : 10,
        mrp: v.mrp ?? null,
        barcode: barcodeVal,
        availableQuantity: v.availableQuantity || 0,
      });
    }
    variantCreateData = { create: variantItems };
  } else {
    // Products without options receive one default variant
    const defaultSku = await getNextSequentialSku(categorySlug, 0, 1);
    variantCreateData = {
      create: [
        {
          sku: defaultSku,
          variantName: "Standard",
          costPrice: 0,
          sellingPrice: 0,
          packCount: 1,
          barcode: defaultSku,
          availableQuantity: 0,
        },
      ],
    };
  }

  const product = await prisma.product.create({
    data: {
      name,
      slug: productSlug,
      categoryId,
      description: description || null,
      material: material || null,
      dimensions: dimensions || null,
      targetAgeGroup: targetAgeGroup || null,
      images: images && images.length > 0 ? {
        create: images.map((img, idx) => ({
          imageUrl: img.url,
          altText: img.altText || name,
          isPrimary: img.isPrimary || idx === 0,
          sortOrder: img.sortOrder ?? idx,
        })),
      } : undefined,
      variants: variantCreateData,
    },
    include: {
      category: true,
      images: true,
      variants: true,
    },
  });

  await logAudit({
    userId: actorId,
    action: "create",
    entityType: "product",
    entityId: product.id,
    newValue: { name, slug, categoryId },
  });

  return product;
}

export async function updateProduct(id: string, data: ProductUpdateInput, actorId: string) {
  const product = await prisma.product.update({
    where: { id },
    data: {
      name: data.name,
      slug: data.slug ? data.slug.toLowerCase() : undefined,
      categoryId: data.categoryId,
      description: data.description,
      material: data.material,
      dimensions: data.dimensions,
      targetAgeGroup: data.targetAgeGroup,
      isActive: data.isActive,
    },
    include: {
      category: true,
      images: true,
      variants: true,
    },
  });

  if (data.images && data.images.length > 0) {
    await prisma.productImage.deleteMany({ where: { productId: id } });
    await prisma.productImage.createMany({
      data: data.images.map((img, idx) => ({
        productId: id,
        imageUrl: img.url,
        altText: img.altText || data.name || product.name,
        isPrimary: img.isPrimary ?? (idx === 0),
        sortOrder: img.sortOrder ?? idx,
      })),
    });
  }

  await logAudit({
    userId: actorId,
    action: "update",
    entityType: "product",
    entityId: id,
    newValue: data as Record<string, unknown>,
  });

  return await prisma.product.findUnique({
    where: { id },
    include: {
      category: true,
      images: true,
      variants: true,
    },
  });
}

export async function deleteProduct(id: string, actorId: string) {
  const product = await prisma.product.update({
    where: { id },
    data: { isActive: false },
  });

  await logAudit({
    userId: actorId,
    action: "delete",
    entityType: "product",
    entityId: id,
  });

  return product;
}

export async function bulkDeleteProducts(ids: string[], actorId: string) {
  const uniqueIds = Array.from(new Set(ids.filter((id) => id.trim().length > 0)));
  if (uniqueIds.length === 0) {
    return { count: 0 };
  }

  const result = await prisma.product.updateMany({
    where: { id: { in: uniqueIds }, isActive: true },
    data: { isActive: false },
  });

  await logAudit({
    userId: actorId,
    action: "bulk_delete",
    entityType: "product",
    entityId: uniqueIds.join(","),
    newValue: { count: result.count },
  });

  return result;
}

export async function deleteCategory(id: string, actorId: string) {
  const activeProductCount = await prisma.product.count({
    where: { categoryId: id, isActive: true },
  });

  if (activeProductCount > 0) {
    throw new Error(
      `Cannot delete category with ${activeProductCount} active product(s). Delete or reassign those products first.`
    );
  }

  const totalProductCount = await prisma.product.count({
    where: { categoryId: id },
  });

  const category =
    totalProductCount === 0
      ? await prisma.productCategory.delete({ where: { id } })
      : await prisma.productCategory.update({
          where: { id },
          data: { isActive: false },
        });

  await logAudit({
    userId: actorId,
    action: "delete",
    entityType: "category",
    entityId: id,
  });

  return category;
}
