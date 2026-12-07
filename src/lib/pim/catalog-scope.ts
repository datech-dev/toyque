import { PimProductStatus, Prisma } from "@prisma/client";

/**
 * Single Source of Truth for Master Product visibility across all TOYQUE modules:
 * Products & Catalog, Inventory & Stock, Barcode Labels, POS, Manual Orders,
 * Dashboard Alerts, Storefront, and Excel Export.
 */
export const ACTIVE_MASTER_PRODUCT_WHERE: Prisma.ProductWhereInput = {
  isActive: true,
  deletedAt: null,
  status: {
    notIn: [PimProductStatus.ARCHIVED, PimProductStatus.INACTIVE],
  },
};

export const ACTIVE_MASTER_VARIANT_WHERE: Prisma.ProductVariantWhereInput = {
  isActive: true,
  product: ACTIVE_MASTER_PRODUCT_WHERE,
};

export const ACTIVE_MASTER_CATEGORY_WHERE: Prisma.ProductCategoryWhereInput = {
  isActive: true,
  products: {
    some: ACTIVE_MASTER_PRODUCT_WHERE,
  },
};
