import { z } from "zod";

export const bulkProductSchema = z.object({
  code: z.string().trim().max(64).optional().nullable(),
  name: z.string().trim().min(2, "Product name is required").max(160),
  category: z.string().trim().min(1, "Category is required").max(80).default("Return Gifts"),
  description: z.string().trim().max(2000).optional().nullable(),
  imageUrl: z.string().trim().max(500).optional().nullable(),
  targetAgeGroup: z.string().trim().max(40).optional().nullable(),
  packSize: z.string().trim().max(60).optional().nullable(),
  moq: z.coerce.number().int().min(25, "Minimum order quantity is 25 pcs").default(25),
  mrp: z.coerce.number().min(0, "MRP must be non-negative").optional().nullable(),
  bulkPrice: z.coerce.number().min(0, "Bulk price must be non-negative"),
  leadTimeDays: z.coerce.number().int().min(0, "Lead time cannot be negative").default(5),
  leadTimeLabel: z.string().trim().max(80).optional().nullable(),
  supplierName: z.string().trim().max(120).optional().nullable(),
  supplierCost: z.coerce.number().min(0, "Supplier cost must be non-negative").optional().nullable(),
  isAvailable: z.boolean().default(true),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().default(0),
});

export const bulkProductUpdateSchema = bulkProductSchema.partial();

export type BulkProductInput = z.infer<typeof bulkProductSchema>;
export type BulkProductUpdateInput = z.infer<typeof bulkProductUpdateSchema>;
