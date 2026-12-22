import { prisma } from "@/lib/prisma";
import { UserRole } from "@prisma/client";
import { ACTIVE_MASTER_PRODUCT_WHERE } from "@/lib/pim/catalog-scope";

export interface BulkAccessResult {
  allowed: boolean;
  isStaff: boolean;
  isBulkBuyer: boolean;
  customerId: string | null;
  customerName: string | null;
  reason: "ok" | "unauthenticated" | "inactive" | "not_approved";
}

export interface BulkCatalogVariant {
  id: string;
  sku: string;
  variantName: string;
  color: string | null;
  sizeOrStyle: string | null;
  packCount: number;
  mrp: string | null;
  sellingPrice: string;
  bulkPrice: string | null;
  bulkMoq: number;
  availableQuantity: number;
}

export interface BulkCatalogProduct {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  targetAgeGroup: string | null;
  imageUrl: string | null;
  variants: BulkCatalogVariant[];
}

export interface BulkCatalogCategory {
  id: string;
  name: string;
  slug: string;
  count: number;
}

/**
 * Verify bulk buyer access directly against the database.
 * Staff roles (OWNER, ADMIN, STAFF) are allowed to preview the portal.
 * Regular customers must have `customers.is_bulk_buyer = true` on their linked profile.
 */
export async function checkBulkBuyerAccess(userId: string | null | undefined): Promise<BulkAccessResult> {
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
 * Fetch active products and variants for the bulk buyers portal.
 * Serializes all Prisma Decimals to 2-decimal-place strings.
 * Explicitly omits internal costPrice, packagingCost, and shippingCost fields.
 */
export async function getBulkCatalog(): Promise<{
  products: BulkCatalogProduct[];
  categories: BulkCatalogCategory[];
}> {
  const rows = await prisma.product.findMany({
    where: {
      ...ACTIVE_MASTER_PRODUCT_WHERE,
      variants: {
        some: { isActive: true },
      },
    },
    orderBy: [{ category: { sortOrder: "asc" } }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      targetAgeGroup: true,
      category: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        take: 1,
        select: { imageUrl: true },
      },
      media: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        take: 1,
        select: { url: true },
      },
      variants: {
        where: { isActive: true },
        orderBy: [{ sellingPrice: "asc" }, { variantName: "asc" }],
        select: {
          id: true,
          sku: true,
          variantName: true,
          color: true,
          sizeOrStyle: true,
          packCount: true,
          mrp: true,
          sellingPrice: true,
          bulkPrice: true,
          bulkMoq: true,
          availableQuantity: true,
        },
      },
    },
  });

  const categoryMap = new Map<string, BulkCatalogCategory>();

  const products: BulkCatalogProduct[] = rows.map((p) => {
    const existing = categoryMap.get(p.category.id);
    if (existing) {
      existing.count += 1;
    } else {
      categoryMap.set(p.category.id, {
        id: p.category.id,
        name: p.category.name,
        slug: p.category.slug,
        count: 1,
      });
    }

    const imageUrl = p.images[0]?.imageUrl || p.media[0]?.url || null;

    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      categoryId: p.category.id,
      categoryName: p.category.name,
      categorySlug: p.category.slug,
      targetAgeGroup: p.targetAgeGroup,
      imageUrl,
      variants: p.variants.map((v) => ({
        id: v.id,
        sku: v.sku,
        variantName: v.variantName,
        color: v.color,
        sizeOrStyle: v.sizeOrStyle,
        packCount: v.packCount,
        mrp: v.mrp !== null ? v.mrp.toFixed(2) : null,
        sellingPrice: v.sellingPrice.toFixed(2),
        bulkPrice: v.bulkPrice !== null ? v.bulkPrice.toFixed(2) : null,
        bulkMoq: v.bulkMoq,
        availableQuantity: v.availableQuantity,
      })),
    };
  });

  return {
    products,
    categories: Array.from(categoryMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    ),
  };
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
  if (raw.length >= 10) {
    return raw.length === 10 ? `91${raw}` : raw;
  }
  return "917338877619";
}
