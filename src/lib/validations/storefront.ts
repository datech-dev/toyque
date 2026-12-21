import { z } from "zod";

export const storefrontOrderSchema = z.object({
  customer: z.object({
    fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
    phone: z
      .string()
      .trim()
      .transform((val) => val.replace(/\D/g, ""))
      .refine((val) => val.length >= 10 && val.length <= 15, {
        message: "Please enter a valid 10-digit mobile number",
      }),
    email: z.string().trim().email("Invalid email address").optional().nullable().or(z.literal("")),
    line1: z.string().trim().min(3, "Street address is required").max(250),
    line2: z.string().trim().max(250).optional().nullable(),
    city: z.string().trim().min(2, "City is required").max(100),
    state: z.string().trim().min(2, "State is required").max(100),
    pincode: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "Please enter a valid 6-digit Indian PIN code"),
    transactionalOptIn: z.boolean().optional().default(false),
    marketingOptIn: z.boolean().optional().default(false),
  }),
  items: z
    .array(
      z.object({
        variantId: z.string().trim().min(1).optional(),
        productId: z.string().trim().min(1).optional(),
        sku: z.string().trim().min(1).optional(),
        quantity: z.number().int().min(1, "Quantity must be at least 1").max(50),
      })
    )
    .min(1, "No products in order bag"),
  paymentMethod: z.enum(["PREPAID", "COD", "UPI", "CARD"]).default("PREPAID"),
  couponCode: z.string().trim().max(40).optional().nullable(),
  giftWrap: z.boolean().optional().default(false),
  giftMessage: z.string().trim().max(300).optional().nullable(),
});

export type ValidatedStorefrontOrderInput = z.infer<typeof storefrontOrderSchema>;

export const magicCheckoutOrderSchema = z.object({
  items: z
    .array(
      z.object({
        variantId: z.string().trim().min(1).optional(),
        productId: z.string().trim().min(1).optional(),
        sku: z.string().trim().min(1).optional(),
        quantity: z.number().int().min(1, "Quantity must be at least 1").max(50),
      })
    )
    .min(1, "No products in order bag"),
  couponCode: z.string().trim().max(40).optional().nullable(),
  giftWrap: z.boolean().optional().default(false),
  giftMessage: z.string().trim().max(300).optional().nullable(),
  prefill: z
    .object({
      name: z.string().trim().max(120).optional(),
      email: z.string().trim().email().optional().or(z.literal("")),
      contact: z.string().trim().max(20).optional(),
    })
    .optional(),
});

export type ValidatedMagicCheckoutOrderInput = z.infer<typeof magicCheckoutOrderSchema>;
