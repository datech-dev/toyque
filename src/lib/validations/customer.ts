import { z } from "zod";
import { phoneSchema, phoneRequiredSchema, emailSchema, pincodeRequiredSchema } from "./common";

/**
 * Customer validation schemas for Toyque.
 */

export const customerCreateSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name is too long"),
  phone: phoneRequiredSchema,
  email: emailSchema.optional().nullable(),
  whatsappNumber: phoneSchema.optional().nullable(),
  transactionalOptIn: z.boolean().default(false),
  marketingOptIn: z.boolean().default(false),
  vipCommunityJoined: z.boolean().default(false),
  isBulkBuyer: z.boolean().default(false),
  addresses: z.array(
    z.object({
      recipientName: z.string().trim().min(2, "Recipient name is required"),
      phone: phoneRequiredSchema,
      line1: z.string().trim().min(1, "Address line 1 is required"),
      line2: z.string().trim().optional().or(z.literal("")),
      city: z.string().trim().min(1, "City is required"),
      state: z.string().trim().min(1, "State is required"),
      pincode: pincodeRequiredSchema,
      isDefault: z.boolean().default(false),
    })
  ).optional().default([]),
});

export const customerUpdateSchema = customerCreateSchema.partial();

export const customerSearchSchema = z.object({
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.enum(["fullName", "createdAt", "totalOrders", "lifetimeValue"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export type CustomerCreateInput = z.infer<typeof customerCreateSchema>;
export type CustomerUpdateInput = z.infer<typeof customerUpdateSchema>;
export type CustomerSearchInput = z.infer<typeof customerSearchSchema>;
