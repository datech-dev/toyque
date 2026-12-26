import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { getChildAgeSegment, getBirthdayMonth } from "@/lib/child-age";
import {
  customerRegisterSchema,
  customerChildSchema,
} from "@/lib/validations/customer-account";
import { rankRecommendedProducts } from "@/services/recommendation.service";
import { matchesCustomerSegment } from "@/services/customer-segmentation.service";

const mockRequireAuth = vi.fn();
vi.mock("@/lib/auth", () => ({
  requireAuth: () => mockRequireAuth(),
}));

describe("Child Age Segments & Birthday Month", () => {
  const ref = new Date("2026-12-26T00:00:00Z");

  it("classifies every age segment accurately", () => {
    expect(getChildAgeSegment(new Date("2026-10-15T00:00:00Z"), ref).label).toBe("Infant");
    expect(getChildAgeSegment(new Date("2026-04-01T00:00:00Z"), ref).label).toBe("Baby");
    expect(getChildAgeSegment(new Date("2025-06-01T00:00:00Z"), ref).label).toBe("Toddler");
    expect(getChildAgeSegment(new Date("2024-06-01T00:00:00Z"), ref).label).toBe("Early Learning");
    expect(getChildAgeSegment(new Date("2022-06-01T00:00:00Z"), ref).label).toBe("Preschool");
    expect(getChildAgeSegment(new Date("2020-06-01T00:00:00Z"), ref).label).toBe("Young Learner");
    expect(getChildAgeSegment(new Date("2017-01-01T00:00:00Z"), ref).label).toBe("Advanced Learning");
  });

  it("returns 1-indexed birthday month", () => {
    expect(getBirthdayMonth("2023-01-15")).toBe(1);
    expect(getBirthdayMonth("2023-12-26")).toBe(12);
  });
});

describe("Minimal Customer Registration & Child Interests Validation", () => {
  it("accepts minimal registration without email", () => {
    const parsed = customerRegisterSchema.safeParse({
      fullName: "Meera Nair",
      mobileNumber: "+91 98765 43210",
      password: "StrongPassword@123",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.email).toBeUndefined();
      expect(parsed.data.mobileNumber).toBe("9876543210");
    }
  });

  it("accepts empty string email as null", () => {
    const parsed = customerRegisterSchema.safeParse({
      fullName: "Meera Nair",
      mobileNumber: "9876543210",
      email: "   ",
      password: "StrongPassword@123",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.email).toBeNull();
    }
  });

  it("validates child interestCategoryIds array", () => {
    const parsed = customerChildSchema.safeParse({
      childName: "Aarav",
      dateOfBirth: "2023-05-10",
      parentalConsentGiven: true,
      interestCategoryIds: ["cat_edu", "cat_wood"],
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.interestCategoryIds).toEqual(["cat_edu", "cat_wood"]);
    }
  });
});

describe("Personalised Toy Recommendations Ranking", () => {
  it("prioritizes age + interest matches above interest-only, age-only, and popular", () => {
    const candidates = [
      { id: "p_pop", targetAgeGroup: "9+ Years", categoryId: "cat_other", subcategoryId: null },
      { id: "p_age", targetAgeGroup: "3-5 Years", categoryId: "cat_other", subcategoryId: null },
      { id: "p_int", targetAgeGroup: "9+ Years", categoryId: "cat_stem", subcategoryId: null },
      { id: "p_both", targetAgeGroup: "3-5 Years", categoryId: "cat_stem", subcategoryId: null },
    ];

    const ranked = rankRecommendedProducts(candidates, ["3-5 Years"], ["cat_stem"], 4);
    expect(ranked.map((r) => r.product.id)).toEqual(["p_both", "p_int", "p_age", "p_pop"]);
    expect(ranked.map((r) => r.matchReason)).toEqual([
      "AGE_AND_INTEREST",
      "INTEREST",
      "AGE",
      "POPULAR",
    ]);
  });
});

describe("Customer Segmentation Foundation", () => {
  const ref = new Date("2026-12-26T00:00:00Z");
  const sampleCustomer = {
    id: "cust_1",
    marketingOptIn: true,
    totalOrders: 3,
    children: [
      {
        dateOfBirth: new Date("2022-05-14T00:00:00Z"), // Preschool, May
        parentalConsentGiven: true,
        interestCategoryIds: ["cat_edu", "cat_music"],
      },
    ],
    purchasedCategoryIds: ["cat_wood"],
  };

  it("matches birthday month, age segment, interest, and purchase history", () => {
    expect(
      matchesCustomerSegment(
        sampleCustomer,
        {
          birthdayMonth: 5,
          ageSegment: "PRESCHOOL",
          interestCategoryId: "cat_music",
          purchasedCategoryId: "cat_wood",
          minOrders: 2,
        },
        ref
      )
    ).toBe(true);
  });

  it("excludes customers without marketingOptIn or parentalConsentGiven", () => {
    expect(
      matchesCustomerSegment(
        { ...sampleCustomer, marketingOptIn: false },
        { birthdayMonth: 5 },
        ref
      )
    ).toBe(false);

    expect(
      matchesCustomerSegment(
        {
          ...sampleCustomer,
          children: [{ ...sampleCustomer.children[0], parentalConsentGiven: false }],
        },
        { birthdayMonth: 5 },
        ref
      )
    ).toBe(false);
  });
});

describe("POST /api/storefront/order Authentication Guard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns HTTP 401 when guest attempts to create an order", async () => {
    const { AuthenticationError } = await import("@/lib/errors");
    mockRequireAuth.mockRejectedValueOnce(
      new AuthenticationError("Authentication required")
    );

    const { POST } = await import("@/app/api/storefront/order/route");
    const req = new NextRequest("http://localhost:3000/api/storefront/order", {
      method: "POST",
      body: JSON.stringify({}),
      headers: { "Content-Type": "application/json" },
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
    const json = await res.json();
    expect(json.code).toBe("AUTHENTICATION_REQUIRED");
  });
});
