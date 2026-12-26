import { z } from "zod";

export const COUPON_DISCOUNT_TYPES = [
  "PERCENTAGE",
  "FIXED",
  "FREE_SHIPPING",
  "BUY_X_GET_Y",
  "CATEGORY",
  "PRODUCT",
  "FIRST_ORDER",
  "MIN_CART_VALUE",
  "BUNDLE",
  "CUSTOMER_SPECIFIC",
] as const;

export const COUPON_STATUSES = [
  "DRAFT",
  "ACTIVE",
  "PAUSED",
  "EXPIRED",
  "ARCHIVED",
] as const;

export const PROMOTION_TYPES = ["COUPON", "AUTOMATIC", "TARGETED"] as const;
export const RULE_MATCH_MODES = ["ALL", "ANY"] as const;

export const CAMPAIGN_TYPES = [
  "WELCOME",
  "BIRTHDAY",
  "REPEAT_PURCHASE",
  "WIN_BACK",
  "FESTIVAL",
  "CART_RECOVERY",
  "CUSTOM",
] as const;

export const CAMPAIGN_STATUSES = [
  "DRAFT",
  "SCHEDULED",
  "ACTIVE",
  "PAUSED",
  "COMPLETED",
  "ARCHIVED",
] as const;

export const CONDITION_FIELDS = [
  "customer_registered",
  "customer_total_orders",
  "customer_lifetime_value",
  "customer_inactive_days",
  "cart_subtotal",
  "cart_quantity",
  "product_category_slug",
  "product_brand",
  "product_age_group",
  "shipping_state",
  "shipping_pincode",
  "child_age_segment",
  "child_birthday_month",
  "child_interest_category_id",
  "child_count",
] as const;

export const CONDITION_OPERATORS = [
  "EQ",
  "NEQ",
  "GTE",
  "LTE",
  "GT",
  "LT",
  "IN",
  "NOT_IN",
  "CONTAINS",
] as const;

export const couponConditionSchema = z.object({
  field: z.enum(CONDITION_FIELDS),
  operator: z.enum(CONDITION_OPERATORS),
  value: z.union([
    z.string(),
    z.number(),
    z.boolean(),
    z.array(z.string()),
    z.array(z.number()),
  ]),
  groupIndex: z.number().int().min(0).max(10).optional().default(0),
});

export const couponTargetingConfigSchema = z
  .object({
    // Customer targeting
    customerAudience: z
      .enum(["ALL", "REGISTERED", "FIRST_TIME", "EXISTING", "SELECTED"])
      .optional()
      .default("ALL"),
    minPreviousOrders: z.number().int().min(0).optional().nullable(),
    minLifetimeValue: z.number().min(0).optional().nullable(),
    inactiveDaysMin: z.number().int().min(1).optional().nullable(),
    // Child profile targeting (DPDP consent enforced in engine)
    childAgeSegments: z.array(z.string()).optional().default([]),
    childBirthdayMonths: z.array(z.number().int().min(1).max(12)).optional().default([]),
    upcomingBirthdayDays: z.number().int().min(1).max(60).optional().nullable(),
    childInterestCategoryIds: z.array(z.string()).optional().default([]),
    minChildrenCount: z.number().int().min(1).optional().nullable(),
    // Product targeting
    brands: z.array(z.string()).optional().default([]),
    productAgeGroups: z.array(z.string()).optional().default([]),
    minProductPrice: z.number().min(0).optional().nullable(),
    // Location targeting
    states: z.array(z.string()).optional().default([]),
    pincodes: z.array(z.string()).optional().default([]),
    regions: z.array(z.string()).optional().default([]),
    // Stacking control
    allowWithAutomatic: z.boolean().optional().default(false),
    percentageMode: z.boolean().optional().default(false),
  })
  .partial();

const createCouponBaseSchema = z.object({
    name: z.string().trim().min(2, "Coupon name is required.").max(120),
    code: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))
      .refine((v) => v.length >= 3 && v.length <= 40, {
        message: "Coupon code must be 3–40 letters, numbers, hyphens, or underscores.",
      }),
    internalDescription: z.string().trim().max(500).optional().nullable(),
    description: z.string().trim().max(400).optional().nullable(),
    promotionType: z.enum(PROMOTION_TYPES).optional().default("COUPON"),
    discountType: z.enum(COUPON_DISCOUNT_TYPES),
    discountValue: z.coerce.number().min(0, "Discount value cannot be negative."),
    minOrderAmount: z.coerce.number().min(0).optional().default(0),
    maxDiscountAmount: z.coerce.number().min(0).optional().nullable(),
    minEligibleQuantity: z.coerce.number().int().min(1).optional().nullable(),
    maxEligibleQuantity: z.coerce.number().int().min(1).optional().nullable(),
    buyQuantity: z.coerce.number().int().min(1).optional().nullable(),
    getQuantity: z.coerce.number().int().min(1).optional().nullable(),
    usageLimit: z.coerce.number().int().min(1).optional().nullable(),
    usageLimitPerCustomer: z.coerce.number().int().min(1).optional().nullable(),
    firstOrderOnly: z.boolean().optional().default(false),
    newCustomersOnly: z.boolean().optional().default(false),
    existingCustomersOnly: z.boolean().optional().default(false),
    startsAt: z.string().optional().nullable(),
    expiresAt: z.string().optional().nullable(),
    status: z.enum(COUPON_STATUSES).optional().default("ACTIVE"),
    isActive: z.boolean().optional().default(true),
    isStackable: z.boolean().optional().default(false),
    isExclusive: z.boolean().optional().default(false),
    priority: z.coerce.number().int().min(-100).max(1000).optional().default(0),
    ruleMatchMode: z.enum(RULE_MATCH_MODES).optional().default("ALL"),
    codePrefix: z.string().trim().max(16).optional().nullable(),
    targetingConfig: couponTargetingConfigSchema.optional().nullable(),
    productIds: z.array(z.string()).optional().default([]),
    excludedProductIds: z.array(z.string()).optional().default([]),
    categoryIds: z.array(z.string()).optional().default([]),
    excludedCategoryIds: z.array(z.string()).optional().default([]),
    customerIds: z.array(z.string()).optional().default([]),
    conditions: z.array(couponConditionSchema).optional().default([]),
});

export const createCouponSchema = createCouponBaseSchema.superRefine((data, ctx) => {
    if (
      data.discountType !== "FREE_SHIPPING" &&
      data.discountType !== "BUY_X_GET_Y" &&
      data.discountValue <= 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["discountValue"],
        message: "Discount value must be greater than 0.",
      });
    }
    if (data.discountType === "PERCENTAGE" && data.discountValue > 90) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["discountValue"],
        message: "Percentage discount cannot exceed 90%.",
      });
    }
    if (data.startsAt && data.expiresAt) {
      const start = new Date(data.startsAt);
      const end = new Date(data.expiresAt);
      if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end <= start) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["expiresAt"],
          message: "Expiry date must be after start date.",
        });
      }
    }
    if (data.discountType === "BUY_X_GET_Y") {
      if (!data.buyQuantity || data.buyQuantity < 1 || !data.getQuantity || data.getQuantity < 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["buyQuantity"],
          message: "Buy X and Get Y quantities must both be at least 1.",
        });
      }
    }
  });

export const bulkGenerateCodesSchema = z.object({
  prefix: z
    .string()
    .trim()
    .toUpperCase()
    .transform((v) => v.replace(/[^A-Z0-9]/g, ""))
    .refine((v) => v.length >= 0 && v.length <= 12, {
      message: "Prefix must be 12 characters or fewer.",
    })
    .optional()
    .default("TOY"),
  count: z.coerce.number().int().min(1).max(200),
  length: z.coerce.number().int().min(4).max(16).optional().default(8),
  template: createCouponBaseSchema.omit({ code: true }).optional(),
});

export const createCampaignSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional().nullable(),
  campaignType: z.enum(CAMPAIGN_TYPES).default("CUSTOM"),
  status: z.enum(CAMPAIGN_STATUSES).optional().default("DRAFT"),
  triggerConfig: z.record(z.string(), z.unknown()).optional().nullable(),
  audienceConfig: z.record(z.string(), z.unknown()).optional().nullable(),
  startsAt: z.string().optional().nullable(),
  endsAt: z.string().optional().nullable(),
  couponIds: z.array(z.string()).optional().default([]),
});

export const promotionEvaluateRequestSchema = z.object({
  couponCode: z.string().trim().optional().nullable(),
  couponCodes: z.array(z.string().trim()).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().optional(),
        variantId: z.string().optional(),
        sku: z.string().optional(),
        quantity: z.number().int().min(1).max(100),
      })
    )
    .min(1, "Cart must contain at least one item."),
  shippingState: z.string().trim().optional().nullable(),
  shippingPincode: z.string().trim().optional().nullable(),
});

export type CouponConditionInput = z.infer<typeof couponConditionSchema>;
export type CouponTargetingConfig = z.infer<typeof couponTargetingConfigSchema>;
export type CreateCouponInput = z.input<typeof createCouponSchema>;
export type BulkGenerateCodesInput = z.input<typeof bulkGenerateCodesSchema>;
export type CreateCampaignInput = z.input<typeof createCampaignSchema>;
