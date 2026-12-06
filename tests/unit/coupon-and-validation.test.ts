import { describe, it, expect } from "vitest";
import { CouponDiscountType } from "@prisma/client";
import { computeCouponDiscount } from "@/services/coupon.service";
import { storefrontOrderSchema } from "@/lib/validations/storefront";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limiter";

describe("Coupon Discount Calculation", () => {
  it("computes percentage discount with max cap", () => {
    const discount = computeCouponDiscount({
      discountType: CouponDiscountType.PERCENTAGE,
      discountValue: 20,
      minOrderAmount: 500,
      maxDiscountAmount: 150,
      subtotal: 1000,
    });
    expect(discount).toBe(150);
  });

  it("returns 0 when subtotal is below minimum order amount", () => {
    const discount = computeCouponDiscount({
      discountType: CouponDiscountType.FIXED,
      discountValue: 100,
      minOrderAmount: 500,
      subtotal: 450,
    });
    expect(discount).toBe(0);
  });

  it("caps fixed discount at subtotal", () => {
    const discount = computeCouponDiscount({
      discountType: CouponDiscountType.FIXED,
      discountValue: 500,
      minOrderAmount: 0,
      subtotal: 300,
    });
    expect(discount).toBe(300);
  });
});

describe("Storefront Checkout Zod Validation", () => {
  it("strips unvalidated client fields and defaults consents to false", () => {
    const parsed = storefrontOrderSchema.parse({
      customer: {
        fullName: "Ananya Rao",
        phone: "+91 98401 23456",
        line1: "12 Gandhi Nagar",
        city: "Chennai",
        state: "Tamil Nadu",
        pincode: "600020",
      },
      items: [{ productId: "prod_1", quantity: 2 }],
      paymentMethod: "COD",
      discountAmount: 99999,
    } as any);

    expect((parsed as any).discountAmount).toBeUndefined();
    expect(parsed.customer.transactionalOptIn).toBe(false);
    expect(parsed.customer.marketingOptIn).toBe(false);
    expect(parsed.customer.phone).toBe("919840123456");
  });

  it("rejects invalid 6-digit pincodes", () => {
    const res = storefrontOrderSchema.safeParse({
      customer: {
        fullName: "Test User",
        phone: "9840123456",
        line1: "12 Street",
        city: "Chennai",
        state: "Tamil Nadu",
        pincode: "6000",
      },
      items: [{ productId: "prod_1", quantity: 1 }],
    });
    expect(res.success).toBe(false);
  });
});

describe("Rate Limiter", () => {
  it("blocks requests exceeding the limit within the window", () => {
    const key = `test-limit-${Date.now()}`;
    resetRateLimit(key);
    expect(checkRateLimit(key, 2, 60).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60).allowed).toBe(false);
  });
});
