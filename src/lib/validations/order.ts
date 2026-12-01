import { z } from "zod";

export const orderChannelEnum = z.enum([
  "WEBSITE_DIRECT",
  "AMAZON_INDIA",
  "MEESHO",
  "WHATSAPP_CONCIERGE",
  "INSTAGRAM_MANUAL",
  "POS_STORE",
]);

export const orderStatusEnum = z.enum([
  "PENDING_PAYMENT",
  "CONFIRMED",
  "PACKED",
  "DISPATCHED",
  "DELIVERED",
  "RETURN_PENDING",
  "RETURNED",
  "CANCELLED",
]);

export const paymentStatusEnum = z.enum([
  "PENDING",
  "AUTHORIZED",
  "PAID",
  "PARTIALLY_REFUNDED",
  "REFUNDED",
  "FAILED",
  "UNPAID_COD",
]);

export const orderItemInputSchema = z.object({
  variantId: z.string().min(1, "Variant ID is required"),
  quantity: z.coerce.number().int().positive("Quantity must be at least 1"),
});

export const shippingAddressSchema = z.object({
  recipientName: z.string().min(2, "Recipient name is required"),
  phone: z.string().min(10, "Valid phone number is required"),
  line1: z.string().min(1, "Address line 1 is required"),
  line2: z.string().optional().nullable(),
  city: z.string().min(1, "City is required"),
  state: z.string().min(1, "State is required"),
  pincode: z.string().length(6, "Pincode must be 6 digits"),
});

export const orderCreateSchema = z.object({
  channel: orderChannelEnum.default("WEBSITE_DIRECT"),
  channelOrderId: z.string().optional().nullable(),
  customerId: z.string().min(1, "Customer ID is required"),
  items: z.array(orderItemInputSchema).min(1, "At least one item is required"),
  shippingAddress: shippingAddressSchema,
  paymentMethod: z.enum(["ONLINE_GATEWAY", "COD"]).default("ONLINE_GATEWAY"),
  marketingConsent: z.boolean().default(false),
  transactionalConsent: z.boolean().default(false),
});

export const orderStatusUpdateSchema = z.object({
  status: orderStatusEnum,
});

export type OrderCreateInput = z.infer<typeof orderCreateSchema>;
export type OrderStatusUpdateInput = z.infer<typeof orderStatusUpdateSchema>;
