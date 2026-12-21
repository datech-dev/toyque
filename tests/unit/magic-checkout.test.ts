import { describe, it, expect } from "vitest";
import { CouponDiscountType } from "@prisma/client";
import {
  computeMagicShippingQuote,
  formatCouponForMagicCheckout,
} from "@/services/magic-checkout.service";
import { magicCheckoutOrderSchema } from "@/lib/validations/storefront";

describe("Razorpay Magic Checkout helpers", () => {
  it("computes prepaid-only shipping quote in paise", () => {
    const belowThreshold = computeMagicShippingQuote(500);
    expect(belowThreshold.shippingFeePaise).toBe(7000);
    expect(belowThreshold.codAvailable).toBe(false);
    expect(belowThreshold.codFeePaise).toBe(0);

    const aboveThreshold = computeMagicShippingQuote(1200);
    expect(aboveThreshold.shippingFeePaise).toBe(0);
    expect(aboveThreshold.codAvailable).toBe(false);
    expect(aboveThreshold.codFeePaise).toBe(0);
  });

  it("formats flat and capped percentage coupons as fixed_amount in paise", () => {
    const flatPromo = formatCouponForMagicCheckout({
      id: "coup_1",
      code: "FLAT100",
      discountType: CouponDiscountType.FLAT,
      discountValue: 100,
      minOrderAmount: 500,
      subtotal: 800,
    });
    expect(flatPromo.value_type).toBe("fixed_amount");
    expect(flatPromo.value).toBe(10000);
    expect(flatPromo.type).toBe("coupon");

    const pctPromo = formatCouponForMagicCheckout({
      id: "coup_2",
      code: "SAVE20",
      discountType: CouponDiscountType.PERCENTAGE,
      discountValue: 20,
      minOrderAmount: 500,
      maxDiscountAmount: 150,
      subtotal: 1000,
    });
    expect(pctPromo.value_type).toBe("fixed_amount");
    expect(pctPromo.value).toBe(15000); // capped at ₹150
  });

  it("validates magicCheckoutOrderSchema without requiring manual address", () => {
    const parsed = magicCheckoutOrderSchema.safeParse({
      items: [{ variantId: "SKU-1", quantity: 2 }],
      giftWrap: true,
      giftMessage: "Happy Birthday!",
    });
    expect(parsed.success).toBe(true);

    const empty = magicCheckoutOrderSchema.safeParse({ items: [] });
    expect(empty.success).toBe(false);
  });
});
