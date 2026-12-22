import { z } from "zod";

export const productVariantSchema = z.object({
  id: z.string().optional(),
  sku: z.string().optional().default(""),
  variantName: z.string().min(1, "Variant name is required").default("Standard"),
  color: z.string().optional().nullable(),
  sizeOrStyle: z.string().optional().nullable(),
  packCount: z.coerce.number().int().positive().default(1),
  costPrice: z.coerce.number().min(0, "Cost price must be non-negative").default(0),
  sellingPrice: z.coerce.number().min(0, "Selling price must be non-negative").default(0),
  bulkPrice: z.coerce.number().min(0, "Bulk price must be non-negative").optional().nullable(),
  bulkMoq: z.coerce.number().int().positive("MOQ must be at least 1").default(10),
  mrp: z.coerce.number().min(0).optional().nullable(),
  barcode: z.string().optional().nullable(),
  availableQuantity: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export const productImageSchema = z.object({
  id: z.string().optional(),
  url: z.string().min(1, "Image path or URL is required"),
  altText: z.string().optional().nullable(),
  isPrimary: z.boolean().default(false),
  sortOrder: z.number().int().default(0),
});

export const productCreateSchema = z.object({
  name: z.string().min(2, "Product name must be at least 2 characters"),
  slug: z.string().optional().default(""),
  categoryId: z.string().min(1, "Category is required"),
  description: z.string().optional().nullable(),
  material: z.string().optional().nullable(),
  dimensions: z.string().optional().nullable(),
  targetAgeGroup: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
  images: z.array(productImageSchema).default([]),
  variants: z.array(productVariantSchema).default([]),
});

export const productUpdateSchema = productCreateSchema.partial().extend({
  id: z.string().optional(),
});

export const productSearchSchema = z.object({
  search: z.string().optional(),
  categoryId: z.string().optional(),
  targetAgeGroup: z.string().optional(),
  status: z.enum(["all", "ACTIVE", "DRAFT", "PENDING_APPROVAL", "INACTIVE", "ARCHIVED"]).default("all"),
  stockStatus: z.enum(["all", "in_stock", "low_stock", "out_of_stock"]).default("all"),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
  sortBy: z.enum(["name", "createdAt"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export type ProductCreateInput = z.infer<typeof productCreateSchema>;
export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;
export type ProductSearchInput = z.infer<typeof productSearchSchema>;
