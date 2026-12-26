import { describe, it, expect } from "vitest";
import { CouponDiscountType, CouponStatus, PromotionType, RuleMatchMode } from "@prisma/client";
import {
  calculatePromotionDiscount,
  resolveStackingAndPriority,
  type CartLineContext,
  type DiscountablePromotion,
} from "@/services/promotion-discount-engine.service";
import {
  evaluateCouponEligibility,
  type CustomerEligibilityContext,
  type EligibilityTargetCoupon,
} from "@/services/promotion-eligibility.service";
import { generateUniqueCouponCodes } from "@/services/coupon-management.service";
import { createCouponSchema } from "@/lib/validations/coupon";

const sampleLines: CartLineContext[] = [
  {
    productId: "prod_edu_1",
    variantId: "var_1",
    sku: "TQ-EDU-1",
    name: "Wooden Abacus",
    categoryId: "cat_edu",
    categorySlug: "educational-toys",
    subcategoryId: null,
    brand: "Toyque",
    targetAgeGroup: "3-5 Years",
    unitPrice: 500,
    quantity: 2,
    lineTotal: 1000,
  },
  {
    productId: "prod_music_1",
    variantId: "var_2",
    sku: "TQ-MUS-1",
    name: "Rainbow Xylophone",
    categoryId: "cat_music",
    categorySlug: "musical-toys",
    subcategoryId: null,
    brand: "SoundKids",
    targetAgeGroup: "1-2 Years",
    unitPrice: 300,
    quantity: 1,
    lineTotal: 300,
  },
];

function makePromo(overrides: Partial<DiscountablePromotion> = {}): DiscountablePromotion {
  return {
    id: "promo_1",
    name: "Test Promo",
    code: "TEST10",
    description: "Test description",
    promotionType: PromotionType.COUPON,
    discountType: CouponDiscountType.PERCENTAGE,
    discountValue: 10,
    minOrderAmount: 0,
    maxDiscountAmount: null,
    minEligibleQuantity: null,
    maxEligibleQuantity: null,
    buyQuantity: null,
    getQuantity: null,
    isStackable: false,
    isExclusive: false,
    priority: 0,
    targetingConfig: null,
    includedProductIds: [],
    excludedProductIds: [],
    includedCategoryIds: [],
    excludedCategoryIds: [],
    ...overrides,
  };
}

function makeEligibilityCoupon(
  overrides: Partial<EligibilityTargetCoupon> = {}
): EligibilityTargetCoupon {
  return {
    ...makePromo(),
    status: CouponStatus.ACTIVE,
    isActive: true,
    startsAt: null,
    expiresAt: null,
    usageLimit: null,
    usageLimitPerCustomer: null,
    usedCount: 0,
    firstOrderOnly: false,
    newCustomersOnly: false,
    existingCustomersOnly: false,
    ruleMatchMode: RuleMatchMode.ALL,
    includedCustomerIds: [],
    excludedCustomerIds: [],
    conditions: [],
    customerRedeemedCount: 0,
    ...overrides,
  };
}

function makeCustomer(
  overrides: Partial<CustomerEligibilityContext> = {}
): CustomerEligibilityContext {
  return {
    customerId: "cust_1",
    isRegistered: true,
    totalOrders: 0,
    lifetimeValue: 0,
    lastOrderAt: null,
    children: [],
    assignedCouponIds: [],
    shippingState: "Tamil Nadu",
    shippingPincode: "600001",
    ...overrides,
  };
}

describe("Discount Calculation Engine", () => {
  it("calculates percentage discount with max discount cap", () => {
    const res = calculatePromotionDiscount({
      promotion: makePromo({ discountType: CouponDiscountType.PERCENTAGE, discountValue: 20, maxDiscountAmount: 150 }),
      lines: sampleLines,
      cartSubtotal: 1300,
      shippingFee: 70,
    });
    expect(res.discountAmount).toBe(150);
  });

  it("calculates fixed discount capped at subtotal", () => {
    const res = calculatePromotionDiscount({
      promotion: makePromo({ discountType: CouponDiscountType.FIXED, discountValue: 2000 }),
      lines: sampleLines,
      cartSubtotal: 1300,
      shippingFee: 70,
    });
    expect(res.discountAmount).toBe(1300);
  });

  it("calculates free shipping discount", () => {
    const res = calculatePromotionDiscount({
      promotion: makePromo({ discountType: CouponDiscountType.FREE_SHIPPING, discountValue: 0 }),
      lines: sampleLines,
      cartSubtotal: 600,
      shippingFee: 70,
    });
    expect(res.discountAmount).toBe(0);
    expect(res.shippingDiscountAmount).toBe(70);
  });

  it("calculates Buy X Get Y (cheapest item free)", () => {
    const res = calculatePromotionDiscount({
      promotion: makePromo({
        discountType: CouponDiscountType.BUY_X_GET_Y,
        buyQuantity: 2,
        getQuantity: 1,
        discountValue: 0,
      }),
      lines: sampleLines, // qty 3: ₹500, ₹500, ₹300
      cartSubtotal: 1300,
      shippingFee: 0,
    });
    expect(res.discountAmount).toBe(300);
  });

  it("calculates category-specific and product-specific discounts", () => {
    const catRes = calculatePromotionDiscount({
      promotion: makePromo({
        discountType: CouponDiscountType.CATEGORY,
        discountValue: 15,
        includedCategoryIds: ["cat_edu"],
      }),
      lines: sampleLines, // edu subtotal = 1000
      cartSubtotal: 1300,
      shippingFee: 0,
    });
    expect(catRes.discountAmount).toBe(150);

    const prodRes = calculatePromotionDiscount({
      promotion: makePromo({
        discountType: CouponDiscountType.PRODUCT,
        discountValue: 50,
        includedProductIds: ["prod_music_1"],
      }),
      lines: sampleLines,
      cartSubtotal: 1300,
      shippingFee: 0,
    });
    expect(prodRes.discountAmount).toBe(50);
  });
});

describe("Eligibility & Rule Engine", () => {
  const now = new Date("2026-12-26T12:00:00Z");

  it("rejects expired, future-dated, and usage-exhausted coupons", () => {
    expect(
      evaluateCouponEligibility({
        coupon: makeEligibilityCoupon({ expiresAt: new Date("2026-12-01T00:00:00Z") }),
        cartLines: sampleLines,
        cartSubtotal: 1300,
        customer: makeCustomer(),
        now,
      }).eligible
    ).toBe(false);

    expect(
      evaluateCouponEligibility({
        coupon: makeEligibilityCoupon({ startsAt: new Date("2027-01-01T00:00:00Z") }),
        cartLines: sampleLines,
        cartSubtotal: 1300,
        customer: makeCustomer(),
        now,
      }).eligible
    ).toBe(false);

    expect(
      evaluateCouponEligibility({
        coupon: makeEligibilityCoupon({ usageLimit: 10, usedCount: 10 }),
        cartLines: sampleLines,
        cartSubtotal: 1300,
        customer: makeCustomer(),
        now,
      }).eligible
    ).toBe(false);
  });

  it("enforces per-customer limit, min order value, and first-order-only rule", () => {
    expect(
      evaluateCouponEligibility({
        coupon: makeEligibilityCoupon({ usageLimitPerCustomer: 1, customerRedeemedCount: 1 }),
        cartLines: sampleLines,
        cartSubtotal: 1300,
        customer: makeCustomer(),
        now,
      }).eligible
    ).toBe(false);

    expect(
      evaluateCouponEligibility({
        coupon: makeEligibilityCoupon({ minOrderAmount: 1500 }),
        cartLines: sampleLines,
        cartSubtotal: 1300,
        customer: makeCustomer(),
        now,
      }).eligible
    ).toBe(false);

    expect(
      evaluateCouponEligibility({
        coupon: makeEligibilityCoupon({ firstOrderOnly: true }),
        cartLines: sampleLines,
        cartSubtotal: 1300,
        customer: makeCustomer({ totalOrders: 2 }),
        now,
      }).eligible
    ).toBe(false);
  });

  it("enforces child age segment and birthday month targeting WITH DPDP consent", () => {
    const birthdayCoupon = makeEligibilityCoupon({
      targetingConfig: {
        childAgeSegments: ["PRESCHOOL"],
        childBirthdayMonths: [12],
      },
    });

    // Without parental consent -> denied
    expect(
      evaluateCouponEligibility({
        coupon: birthdayCoupon,
        cartLines: sampleLines,
        cartSubtotal: 1300,
        customer: makeCustomer({
          children: [
            {
              dateOfBirth: new Date("2022-12-10T00:00:00Z"),
              parentalConsentGiven: false,
              interestCategoryIds: [],
            },
          ],
        }),
        now,
      }).eligible
    ).toBe(false);

    // With parental consent -> allowed
    expect(
      evaluateCouponEligibility({
        coupon: birthdayCoupon,
        cartLines: sampleLines,
        cartSubtotal: 1300,
        customer: makeCustomer({
          children: [
            {
              dateOfBirth: new Date("2022-12-10T00:00:00Z"),
              parentalConsentGiven: true,
              interestCategoryIds: [],
            },
          ],
        }),
        now,
      }).eligible
    ).toBe(true);
  });

  it("supports AND / OR rule conditions", () => {
    const orCoupon = makeEligibilityCoupon({
      ruleMatchMode: RuleMatchMode.ANY,
      conditions: [
        { field: "shipping_state", operator: "EQ", value: "Kerala", groupIndex: 0 },
        { field: "cart_subtotal", operator: "GTE", value: 1000, groupIndex: 0 },
      ],
    });
    expect(
      evaluateCouponEligibility({
        coupon: orCoupon,
        cartLines: sampleLines,
        cartSubtotal: 1300,
        customer: makeCustomer({ shippingState: "Tamil Nadu" }),
        now,
      }).eligible
    ).toBe(true);

    const andCoupon = makeEligibilityCoupon({
      ruleMatchMode: RuleMatchMode.ALL,
      conditions: [
        { field: "shipping_state", operator: "EQ", value: "Kerala", groupIndex: 0 },
        { field: "cart_subtotal", operator: "GTE", value: 1000, groupIndex: 0 },
      ],
    });
    expect(
      evaluateCouponEligibility({
        coupon: andCoupon,
        cartLines: sampleLines,
        cartSubtotal: 1300,
        customer: makeCustomer({ shippingState: "Tamil Nadu" }),
        now,
      }).eligible
    ).toBe(false);
  });

  it("enforces customer-specific private targeting", () => {
    const vipCoupon = makeEligibilityCoupon({
      discountType: CouponDiscountType.CUSTOMER_SPECIFIC,
      includedCustomerIds: ["cust_vip"],
    });
    expect(
      evaluateCouponEligibility({
        coupon: vipCoupon,
        cartLines: sampleLines,
        cartSubtotal: 1300,
        customer: makeCustomer({ customerId: "cust_other" }),
        now,
      }).eligible
    ).toBe(false);
    expect(
      evaluateCouponEligibility({
        coupon: vipCoupon,
        cartLines: sampleLines,
        cartSubtotal: 1300,
        customer: makeCustomer({ customerId: "cust_vip" }),
        now,
      }).eligible
    ).toBe(true);
  });
});

describe("Stacking, Priority & Code Generation", () => {
  it("defaults to single non-stackable coupon selecting highest priority", () => {
    const pLow = makePromo({ id: "low", code: "LOW", priority: 1, discountValue: 100 });
    const pHigh = makePromo({ id: "high", code: "HIGH", priority: 10, discountValue: 150 });
    const resolved = resolveStackingAndPriority({
      candidates: [
        {
          promotion: pLow,
          result: calculatePromotionDiscount({ promotion: pLow, lines: sampleLines, cartSubtotal: 1300, shippingFee: 0 }),
        },
        {
          promotion: pHigh,
          result: calculatePromotionDiscount({ promotion: pHigh, lines: sampleLines, cartSubtotal: 1300, shippingFee: 0 }),
        },
      ],
      cartSubtotal: 1300,
      shippingFee: 0,
    });
    expect(resolved.applied).toHaveLength(1);
    expect(resolved.applied[0].code).toBe("HIGH");
  });

  it("generates requested count of unique bulk coupon codes with prefix", () => {
    const codes = generateUniqueCouponCodes("FEST", 25, 6);
    expect(codes).toHaveLength(25);
    expect(new Set(codes).size).toBe(25);
    expect(codes.every((c) => c.startsWith("FEST"))).toBe(true);
  });

  it("rejects percentage discounts above 90% in validation schema", () => {
    const bad = createCouponSchema.safeParse({
      name: "Too High",
      code: "BAD99",
      discountType: "PERCENTAGE",
      discountValue: 99,
    });
    expect(bad.success).toBe(false);
  });
});
