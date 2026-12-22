import { prisma } from "@/lib/prisma";
import { UserRole } from "@prisma/client";
import { ACTIVE_MASTER_PRODUCT_WHERE } from "@/lib/pim/catalog-scope";
import type { BulkProductInput, BulkProductUpdateInput } from "@/lib/validations/bulk-product";

export interface BulkAccessResult {
  allowed: boolean;
  isStaff: boolean;
  isBulkBuyer: boolean;
  customerId: string | null;
  customerName: string | null;
  reason: "ok" | "unauthenticated" | "inactive" | "not_approved";
}

export interface BulkCatalogItem {
  id: string;
  code: string | null;
  name: string;
  category: string;
  description: string | null;
  imageUrl: string | null;
  targetAgeGroup: string | null;
  packSize: string | null;
  moq: number;
  mrp: string | null;
  bulkPrice: string;
  leadTimeDays: number;
  leadTimeLabel: string | null;
  isAvailable: boolean;
}

export interface AdminBulkProductItem extends BulkCatalogItem {
  supplierName: string | null;
  supplierCost: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface BulkCatalogCategory {
  name: string;
  count: number;
}

export interface StoreProductCopyOption {
  id: string;
  name: string;
  sku: string;
  category: string;
  imageUrl: string | null;
  targetAgeGroup: string | null;
  mrp: string | null;
  sellingPrice: string;
  description: string | null;
}

/**
 * Verify bulk buyer access directly against the database.
 * Staff roles (OWNER, ADMIN, STAFF) are allowed to preview the portal.
 * Regular customers must have `customers.is_bulk_buyer = true` on their linked profile.
 */
export async function checkBulkBuyerAccess(
  userId: string | null | undefined
): Promise<BulkAccessResult> {
  if (!userId) {
    return {
      allowed: false,
      isStaff: false,
      isBulkBuyer: false,
      customerId: null,
      customerName: null,
      reason: "unauthenticated",
    };
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
    },
  });

  if (!dbUser || !dbUser.isActive) {
    return {
      allowed: false,
      isStaff: false,
      isBulkBuyer: false,
      customerId: null,
      customerName: null,
      reason: "inactive",
    };
  }

  const isStaff =
    dbUser.role === UserRole.OWNER ||
    dbUser.role === UserRole.ADMIN ||
    dbUser.role === UserRole.STAFF;

  const cleanPhone = dbUser.phone ? dbUser.phone.replace(/\D/g, "") : "";
  const customer = await prisma.customer.findFirst({
    where: {
      OR: [
        { userId: dbUser.id },
        ...(cleanPhone ? [{ phone: cleanPhone }] : []),
        ...(dbUser.email ? [{ email: dbUser.email.toLowerCase() }] : []),
      ],
    },
    select: {
      id: true,
      fullName: true,
      isBulkBuyer: true,
      isActive: true,
    },
  });

  const isBulkBuyer = Boolean(customer?.isActive && customer?.isBulkBuyer);

  if (isStaff || isBulkBuyer) {
    return {
      allowed: true,
      isStaff,
      isBulkBuyer,
      customerId: customer?.id ?? null,
      customerName: customer?.fullName ?? dbUser.name,
      reason: "ok",
    };
  }

  return {
    allowed: false,
    isStaff: false,
    isBulkBuyer: false,
    customerId: customer?.id ?? null,
    customerName: customer?.fullName ?? dbUser.name,
    reason: "not_approved",
  };
}

/**
 * Fetch active supplier-sourced bulk products for the /bulk portal.
 * Completely isolated from B2C warehouse inventory (`products` / `product_variants`).
 * Strictly omits internal `supplierName` and `supplierCost` fields.
 */
export async function getBulkCatalog(): Promise<{
  products: BulkCatalogItem[];
  categories: BulkCatalogCategory[];
}> {
  const rows = await prisma.bulkProduct.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { category: "asc" }, { name: "asc" }],
    select: {
      id: true,
      code: true,
      name: true,
      category: true,
      description: true,
      imageUrl: true,
      targetAgeGroup: true,
      packSize: true,
      moq: true,
      mrp: true,
      bulkPrice: true,
      leadTimeDays: true,
      leadTimeLabel: true,
      isAvailable: true,
    },
  });

  const categoryMap = new Map<string, number>();

  const products: BulkCatalogItem[] = rows.map((p) => {
    categoryMap.set(p.category, (categoryMap.get(p.category) ?? 0) + 1);
    return {
      id: p.id,
      code: p.code,
      name: p.name,
      category: p.category,
      description: p.description,
      imageUrl: p.imageUrl,
      targetAgeGroup: p.targetAgeGroup,
      packSize: p.packSize,
      moq: p.moq,
      mrp: p.mrp !== null ? p.mrp.toFixed(2) : null,
      bulkPrice: p.bulkPrice.toFixed(2),
      leadTimeDays: p.leadTimeDays,
      leadTimeLabel: p.leadTimeLabel,
      isAvailable: p.isAvailable,
    };
  });

  const categories: BulkCatalogCategory[] = Array.from(categoryMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return { products, categories };
}

/**
 * Retrieve all bulk products for the internal admin manager (includes supplier info & inactive rows).
 */
export async function getAdminBulkProducts(): Promise<AdminBulkProductItem[]> {
  const rows = await prisma.bulkProduct.findMany({
    orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
  });

  return rows.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
    category: p.category,
    description: p.description,
    imageUrl: p.imageUrl,
    targetAgeGroup: p.targetAgeGroup,
    packSize: p.packSize,
    moq: p.moq,
    mrp: p.mrp !== null ? p.mrp.toFixed(2) : null,
    bulkPrice: p.bulkPrice.toFixed(2),
    leadTimeDays: p.leadTimeDays,
    leadTimeLabel: p.leadTimeLabel,
    supplierName: p.supplierName,
    supplierCost: p.supplierCost !== null ? p.supplierCost.toFixed(2) : null,
    isAvailable: p.isAvailable,
    isActive: p.isActive,
    sortOrder: p.sortOrder,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  }));
}

/**
 * Optional read-only helper allowing admins to copy basic details from an existing B2C product
 * into a new independent BulkProduct record without modifying the B2C store.
 */
export async function getStoreProductsForCopy(): Promise<StoreProductCopyOption[]> {
  const rows = await prisma.product.findMany({
    where: ACTIVE_MASTER_PRODUCT_WHERE,
    orderBy: { name: "asc" },
    take: 200,
    select: {
      id: true,
      name: true,
      description: true,
      targetAgeGroup: true,
      category: { select: { name: true } },
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        take: 1,
        select: { imageUrl: true },
      },
      variants: {
        where: { isActive: true },
        orderBy: { sellingPrice: "asc" },
        take: 1,
        select: { sku: true, mrp: true, sellingPrice: true },
      },
    },
  });

  return rows
    .filter((r) => r.variants.length > 0)
    .map((r) => ({
      id: r.id,
      name: r.name,
      sku: r.variants[0].sku,
      category: r.category.name,
      imageUrl: r.images[0]?.imageUrl ?? null,
      targetAgeGroup: r.targetAgeGroup,
      mrp: r.variants[0].mrp !== null ? r.variants[0].mrp.toFixed(2) : null,
      sellingPrice: r.variants[0].sellingPrice.toFixed(2),
      description: r.description,
    }));
}

function normalizeOptionalString(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export async function createBulkProduct(data: BulkProductInput) {
  return await prisma.bulkProduct.create({
    data: {
      code: normalizeOptionalString(data.code)?.toUpperCase() ?? null,
      name: data.name.trim(),
      category: data.category.trim() || "Return Gifts",
      description: normalizeOptionalString(data.description),
      imageUrl: normalizeOptionalString(data.imageUrl),
      targetAgeGroup: normalizeOptionalString(data.targetAgeGroup),
      packSize: normalizeOptionalString(data.packSize),
      moq: data.moq,
      mrp: data.mrp && data.mrp > 0 ? data.mrp : null,
      bulkPrice: data.bulkPrice,
      leadTimeDays: data.leadTimeDays,
      leadTimeLabel: normalizeOptionalString(data.leadTimeLabel),
      supplierName: normalizeOptionalString(data.supplierName),
      supplierCost:
        data.supplierCost !== undefined && data.supplierCost !== null && data.supplierCost > 0
          ? data.supplierCost
          : null,
      isAvailable: data.isAvailable,
      isActive: data.isActive,
      sortOrder: data.sortOrder,
    },
  });
}

export async function updateBulkProduct(id: string, data: BulkProductUpdateInput) {
  return await prisma.bulkProduct.update({
    where: { id },
    data: {
      ...(data.code !== undefined
        ? { code: normalizeOptionalString(data.code)?.toUpperCase() ?? null }
        : {}),
      ...(data.name !== undefined ? { name: data.name.trim() } : {}),
      ...(data.category !== undefined
        ? { category: data.category.trim() || "Return Gifts" }
        : {}),
      ...(data.description !== undefined
        ? { description: normalizeOptionalString(data.description) }
        : {}),
      ...(data.imageUrl !== undefined
        ? { imageUrl: normalizeOptionalString(data.imageUrl) }
        : {}),
      ...(data.targetAgeGroup !== undefined
        ? { targetAgeGroup: normalizeOptionalString(data.targetAgeGroup) }
        : {}),
      ...(data.packSize !== undefined
        ? { packSize: normalizeOptionalString(data.packSize) }
        : {}),
      ...(data.moq !== undefined ? { moq: data.moq } : {}),
      ...(data.mrp !== undefined ? { mrp: data.mrp && data.mrp > 0 ? data.mrp : null } : {}),
      ...(data.bulkPrice !== undefined ? { bulkPrice: data.bulkPrice } : {}),
      ...(data.leadTimeDays !== undefined ? { leadTimeDays: data.leadTimeDays } : {}),
      ...(data.leadTimeLabel !== undefined
        ? { leadTimeLabel: normalizeOptionalString(data.leadTimeLabel) }
        : {}),
      ...(data.supplierName !== undefined
        ? { supplierName: normalizeOptionalString(data.supplierName) }
        : {}),
      ...(data.supplierCost !== undefined
        ? {
            supplierCost:
              data.supplierCost !== null && data.supplierCost > 0 ? data.supplierCost : null,
          }
        : {}),
      ...(data.isAvailable !== undefined ? { isAvailable: data.isAvailable } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
    },
  });
}

export async function deleteBulkProduct(id: string) {
  return await prisma.bulkProduct.delete({
    where: { id },
  });
}

/**
 * Retrieve the store's WhatsApp business number for bulk quote inquiries.
 */
export async function getBulkWhatsAppNumber(): Promise<string> {
  const setting = await prisma.businessSetting.findUnique({
    where: { key: "contact_whatsapp" },
    select: { value: true },
  });

  const raw = setting?.value?.replace(/\D/g, "") || "";
  const isPlaceholder = raw.length === 0 || /^(91)?0+$/.test(raw);
  if (!isPlaceholder && raw.length >= 10) {
    return raw.length === 10 ? `91${raw}` : raw;
  }
  return "917338877619";
}
