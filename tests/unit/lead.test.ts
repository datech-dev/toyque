import { describe, it, expect } from "vitest";

describe("Customer CRM & Lifetime Value Calculations", () => {
  it("should calculate total customer lifetime value across completed orders", () => {
    const orders = [
      { id: "o1", totalAmount: 499, status: "DELIVERED" },
      { id: "o2", totalAmount: 899, status: "DELIVERED" },
      { id: "o3", totalAmount: 350, status: "RETURNED" }, // Returned
      { id: "o4", totalAmount: 1200, status: "DELIVERED" },
    ];

    const lifetimeValue = orders
      .filter((o) => o.status === "DELIVERED")
      .reduce((sum, o) => sum + o.totalAmount, 0);

    expect(lifetimeValue).toBe(2598);
  });

  it("should evaluate VIP community invitation eligibility based on order thresholds", () => {
    const isVipEligible = (customer: { totalOrders: number; lifetimeValue: number }) => {
      return customer.totalOrders >= 3 || customer.lifetimeValue >= 2000;
    };

    expect(isVipEligible({ totalOrders: 1, lifetimeValue: 500 })).toBe(false);
    expect(isVipEligible({ totalOrders: 3, lifetimeValue: 900 })).toBe(true);
    expect(isVipEligible({ totalOrders: 1, lifetimeValue: 2500 })).toBe(true);
  });
});
