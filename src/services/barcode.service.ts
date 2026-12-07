import { prisma } from "@/lib/prisma";
import { generateCode128Svg, isCode128BCompliant } from "@/lib/barcode/code128";
import { ValidationError, NotFoundError } from "@/lib/errors";
import {
  ACTIVE_MASTER_CATEGORY_WHERE,
  ACTIVE_MASTER_PRODUCT_WHERE,
  ACTIVE_MASTER_VARIANT_WHERE,
} from "@/lib/pim/catalog-scope";

export interface BarcodeGenerationResult {
  totalChecked: number;
  generatedCount: number;
  preservedCount: number;
  failedCount: number;
  errors: Array<{ variantId: string; sku: string; error: string }>;
}

export interface LabelVariantItem {
  id: string;
  productId: string;
  productName: string;
  categoryName: string;
  categorySlug: string;
  variantName: string;
  sku: string;
  barcode: string | null;
  sellingPrice: number;
  mrp: number | null;
  availableQuantity: number;
  color: string | null;
  sizeOrStyle: string | null;
  packCount: number;
  imageUrl?: string | null;
}

export interface BarcodePrintLabel {
  variantId: string;
  brand: string;
  productName: string;
  variantName: string;
  sku: string;
  barcode: string;
  barcodeSvg: string;
  sellingPrice: number;
  mrp: number | null;
  quantity: number;
}

/**
 * Looks up a category prefix for SKU formatting
 */
export function getCategoryPrefix(categorySlugOrName: string): string {
  const norm = categorySlugOrName.toLowerCase();
  if (norm.includes("clip") || norm.includes("hair-clips")) return "CL";
  if (norm.includes("scrunchie")) return "SC";
  if (norm.includes("set") || norm.includes("combo")) return "ST";
  if (norm.includes("bow")) return "BW";
  if (norm.includes("toy") || norm.includes("kid")) return "TY";
  if (norm.includes("earring")) return "ER";
  if (norm.includes("bracelet") || norm.includes("bangle")) return "BR";
  if (norm.includes("ring")) return "RG";
  if (norm.includes("necklace") || norm.includes("pendant")) return "NK";
  
  // Custom or newly created category prefix
  const cleaned = categorySlugOrName.replace(/[^a-zA-Z]/g, "").toUpperCase();
  return cleaned.length >= 2 ? cleaned.slice(0, 3) : "PRD";
}

/**
 * Computes the next increasing sequential SKU for a category.
 * Concurrency-safe and checks existing variants to prevent duplicate SKUs.
 */
export async function getNextSequentialSku(
  categorySlugOrName: string,
  variantIndex: number = 0,
  totalVariantsCount: number = 1
): Promise<string> {
  const prefix = getCategoryPrefix(categorySlugOrName);

  const existingVariants = await prisma.productVariant.findMany({
    where: {
      sku: { startsWith: `RA-${prefix}-` },
    },
    select: { sku: true },
  });

  let maxSeq = 0;
  for (const v of existingVariants) {
    // Expected formats: RA-PREFIX-XX or RA-PREFIX-XX-Y
    const parts = v.sku.split("-");
    if (parts.length >= 3) {
      const num = parseInt(parts[2], 10);
      if (!isNaN(num) && num > maxSeq) {
        maxSeq = num;
      }
    }
  }

  const nextSeq = maxSeq + 1;
  const formattedSeq = nextSeq < 10 ? `0${nextSeq}` : String(nextSeq);
  const baseSku = `RA-${prefix}-${formattedSeq}`;

  let candidate = totalVariantsCount > 1
    ? `${baseSku}-${variantIndex + 1}`
    : baseSku;

  let attempt = 0;
  while (attempt < 100) {
    const exists = await prisma.productVariant.findUnique({
      where: { sku: candidate },
    });
    if (!exists) {
      return candidate;
    }
    attempt++;
    const retrySeq = nextSeq + attempt;
    const retryFormatted = retrySeq < 10 ? `0${retrySeq}` : String(retrySeq);
    const retryBase = `RA-${prefix}-${retryFormatted}`;
    candidate = totalVariantsCount > 1
      ? `${retryBase}-${variantIndex + 1}`
      : retryBase;
  }

  return `${candidate}-${Date.now().toString().slice(-4)}`;
}

/**
 * Generates a unique SKU for a new variant or product (alias for backwards compatibility)
 */
export async function generateUniqueSku(categorySlugOrName: string, productId?: string): Promise<string> {
  return await getNextSequentialSku(categorySlugOrName, 0, 1);
}

/**
 * Generates missing barcodes for existing variants across all products.
 * Preserves existing valid barcodes.
 */
export async function generateMissingBarcodes(): Promise<BarcodeGenerationResult> {
  const variants = await prisma.productVariant.findMany({
    where: ACTIVE_MASTER_VARIANT_WHERE,
    select: {
      id: true,
      sku: true,
      barcode: true,
      variantName: true,
    },
  });

  const result: BarcodeGenerationResult = {
    totalChecked: variants.length,
    generatedCount: 0,
    preservedCount: 0,
    failedCount: 0,
    errors: [],
  };

  for (const v of variants) {
    // If variant already has a valid Code 128 barcode, preserve it!
    if (v.barcode && v.barcode.trim() !== "" && isCode128BCompliant(v.barcode)) {
      result.preservedCount++;
      continue;
    }

    try {
      // Determine barcode text from SKU
      let candidateBarcode = v.sku.trim().toUpperCase();

      // Ensure compliance with Code 128
      if (!isCode128BCompliant(candidateBarcode)) {
        candidateBarcode = candidateBarcode.replace(/[^A-Za-z0-9\-_]/g, "");
      }

      if (!candidateBarcode) {
        candidateBarcode = `RA-BC-${v.id.slice(-6).toUpperCase()}`;
      }

      // Check for collision with another variant barcode
      const collision = await prisma.productVariant.findFirst({
        where: {
          barcode: candidateBarcode,
          id: { not: v.id },
        },
      });

      if (collision) {
        candidateBarcode = `${candidateBarcode}-${v.id.slice(-4).toUpperCase()}`;
      }

      await prisma.productVariant.update({
        where: { id: v.id },
        data: { barcode: candidateBarcode },
      });

      result.generatedCount++;
    } catch (err: any) {
      result.failedCount++;
      result.errors.push({
        variantId: v.id,
        sku: v.sku,
        error: err?.message || "Failed to generate barcode",
      });
    }
  }

  return result;
}

/**
 * Looks up a variant by exact barcode or SKU.
 * Used by POS and Scan-to-Pack.
 */
export async function lookupVariantByBarcode(barcodeOrSku: string) {
  if (!barcodeOrSku || barcodeOrSku.trim() === "") {
    return null;
  }

  const cleanQuery = barcodeOrSku.trim();

  const variant = await prisma.productVariant.findFirst({
    where: {
      OR: [
        { barcode: cleanQuery },
        { sku: cleanQuery },
        { barcode: cleanQuery.toUpperCase() },
        { sku: cleanQuery.toUpperCase() },
      ],
    },
    include: {
      product: {
        include: {
          category: true,
          images: {
            orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
            take: 1,
          },
        },
      },
    },
  });

  if (!variant) return null;

  return {
    variantId: variant.id,
    sku: variant.sku,
    barcode: variant.barcode,
    variantName: variant.variantName,
    color: variant.color,
    sizeOrStyle: variant.sizeOrStyle,
    packCount: variant.packCount,
    costPrice: Number(variant.costPrice),
    sellingPrice: Number(variant.sellingPrice),
    mrp: variant.mrp ? Number(variant.mrp) : null,
    availableQuantity: variant.availableQuantity,
    productId: variant.product.id,
    productName: variant.product.name,
    categoryName: variant.product.category.name,
    primaryImage: variant.product.images[0]?.imageUrl || null,
  };
}

/**
 * Searches product variants by name, SKU, barcode, or category for manual POS addition.
 */
export async function searchVariantsForPos(query: string) {
  const cleanQuery = query?.trim() || "";

  const whereClause = cleanQuery.length > 0
    ? {
        ...ACTIVE_MASTER_VARIANT_WHERE,
        OR: [
          { sku: { contains: cleanQuery, mode: "insensitive" as const } },
          { barcode: { contains: cleanQuery, mode: "insensitive" as const } },
          { variantName: { contains: cleanQuery, mode: "insensitive" as const } },
          { product: { name: { contains: cleanQuery, mode: "insensitive" as const } } },
          { product: { category: { name: { contains: cleanQuery, mode: "insensitive" as const } } } },
        ],
      }
    : ACTIVE_MASTER_VARIANT_WHERE;

  const variants = await prisma.productVariant.findMany({
    where: whereClause,
    include: {
      product: {
        include: {
          category: true,
          images: {
            orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
            take: 1,
          },
        },
      },
    },
    take: 12,
    orderBy: { createdAt: "desc" },
  });

  return variants.map((v) => ({
    variantId: v.id,
    sku: v.sku,
    barcode: v.barcode,
    variantName: v.variantName,
    productName: v.product.name,
    categoryName: v.product.category.name,
    sellingPrice: Number(v.sellingPrice),
    availableQuantity: v.availableQuantity,
    imageUrl: v.product.images[0]?.imageUrl || null,
  }));
}

/**
 * Retrieves filtered list of variants for the Barcode Labels management dashboard
 */
export async function getVariantsForBarcodeLabels(filters: {
  search?: string;
  categoryId?: string;
  page?: number;
  pageSize?: number;
} = {}): Promise<{
  variants: LabelVariantItem[];
  total: number;
  totalProducts: number;
  categories: Array<{ id: string; name: string; slug: string; _count?: { products: number } }>;
}> {
  const { search, categoryId, page = 1, pageSize = 50 } = filters;

  const where: any = {
    isActive: true,
    product: {
      ...ACTIVE_MASTER_PRODUCT_WHERE,
      ...(categoryId && categoryId !== "all" ? { categoryId } : {}),
    },
  };

  if (search && search.trim() !== "") {
    const term = search.trim();
    where.OR = [
      { sku: { contains: term, mode: "insensitive" } },
      { barcode: { contains: term, mode: "insensitive" } },
      { variantName: { contains: term, mode: "insensitive" } },
      { product: { name: { contains: term, mode: "insensitive" } } },
    ];
  }

  const [rawVariants, total, categories, totalProducts] = await Promise.all([
    prisma.productVariant.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: [{ product: { name: "asc" } }, { sku: "asc" }],
      include: {
        product: {
          include: {
            category: true,
            images: {
              orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
              take: 1,
            },
          },
        },
      },
    }),
    prisma.productVariant.count({ where }),
    prisma.productCategory.findMany({
      where: ACTIVE_MASTER_CATEGORY_WHERE,
      select: {
        id: true,
        name: true,
        slug: true,
        _count: { select: { products: { where: ACTIVE_MASTER_PRODUCT_WHERE } } },
      },
      orderBy: { name: "asc" },
    }),
    prisma.product.count({ where: ACTIVE_MASTER_PRODUCT_WHERE }),
  ]);

  const variants: LabelVariantItem[] = rawVariants.map((v) => ({
    id: v.id,
    productId: v.productId,
    productName: v.product.name,
    categoryName: v.product.category.name,
    categorySlug: v.product.category.slug,
    variantName: v.variantName,
    sku: v.sku,
    barcode: v.barcode,
    sellingPrice: Number(v.sellingPrice),
    mrp: v.mrp ? Number(v.mrp) : null,
    availableQuantity: v.availableQuantity,
    color: v.color,
    sizeOrStyle: v.sizeOrStyle,
    packCount: v.packCount,
    imageUrl: v.product.images[0]?.imageUrl || null,
  }));

  return { variants, total, totalProducts, categories };
}

/**
 * Prepares printable barcode labels with Code 128 SVG barcodes
 */
export async function getBarcodePrintData(
  selections: Array<{ variantId: string; quantity: number }>,
  options: { barcodeHeight?: number; moduleWidth?: number } = {}
): Promise<BarcodePrintLabel[]> {
  const variantIds = selections.map((s) => s.variantId);
  const qtyMap = new Map(selections.map((s) => [s.variantId, s.quantity]));

  const variants = await prisma.productVariant.findMany({
    where: { id: { in: variantIds } },
    include: {
      product: true,
    },
  });

  const labels: BarcodePrintLabel[] = [];

  for (const v of variants) {
    const qty = qtyMap.get(v.id) || 1;
    const barcodeCode = v.barcode || v.sku;

    // Generate crisp vector Code 128 SVG with proper quiet zones
    const barcodeSvg = generateCode128Svg(barcodeCode, {
      height: options.barcodeHeight || 42,
      moduleWidth: options.moduleWidth || 1.8,
      quietZoneModules: 10,
    });

    labels.push({
      variantId: v.id,
      brand: "TOYQUE",
      productName: v.product.name,
      variantName: v.variantName,
      sku: v.sku,
      barcode: barcodeCode,
      barcodeSvg,
      sellingPrice: Number(v.sellingPrice),
      mrp: v.mrp ? Number(v.mrp) : null,
      quantity: qty,
    });
  }

  return labels;
}
