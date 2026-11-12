import { describe, it, expect } from "vitest";

describe("Storefront Business Calculations & Logic", () => {
  it("calculates 5% GST and order total correctly", () => {
    const rawSubtotal = 12500;
    const taxPercent = 5;
    const taxAmount = (rawSubtotal * taxPercent) / 100;
    const total = rawSubtotal + taxAmount;

    expect(taxAmount).toBe(625);
    expect(total).toBe(13125);
  });

  it("prevents ordering quantities exceeding available stock", () => {
    const availableQuantity = 3;
    const requestedQuantity = 5;
    const canFulfill = requestedQuantity <= availableQuantity;

    expect(canFulfill).toBe(false);
  });

  it("correctly identifies low stock threshold", () => {
    const stock1 = 2;
    const stock2 = 10;
    const isLowStock = (qty: number) => qty > 0 && qty <= 3;

    expect(isLowStock(stock1)).toBe(true);
    expect(isLowStock(stock2)).toBe(false);
  });

  it("validates newsletter email syntax", () => {
    const validEmail = "priya@example.com";
    const invalidEmail = "invalid-email-address";

    const isValid = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    expect(isValid(validEmail)).toBe(true);
    expect(isValid(invalidEmail)).toBe(false);
  });

  it("handles payment status mapping between COD and prepaid correctly", () => {
    const getPaymentStatus = (method: string) => {
      return method === "COD" ? "UNPAID" : "FULLY_PAID";
    };

    expect(getPaymentStatus("COD")).toBe("UNPAID");
    expect(getPaymentStatus("UPI")).toBe("FULLY_PAID");
    expect(getPaymentStatus("CARD")).toBe("FULLY_PAID");
  });
});

