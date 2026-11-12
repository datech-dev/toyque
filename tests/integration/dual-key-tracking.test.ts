import { describe, it, expect } from "vitest";

describe("Dual-Key Order Tracking Security", () => {
  function validateTrackingInput(orderNumber: string, phone: string) {
    if (!orderNumber || !orderNumber.trim()) {
      throw new Error("Order number is required");
    }

    let digits = phone.trim().replace(/\D/g, "");
    // Extract last 10 digits to normalize domestic +91 prefix
    if (digits.length > 10 && digits.startsWith("91")) {
      digits = digits.slice(-10);
    }

    if (digits.length !== 10) {
      throw new Error("Tracking security: full 10-digit matching phone number is required");
    }

    return { orderNumber: orderNumber.trim(), phone: digits };
  }

  it("permits order tracking lookup with valid order number and full 10-digit phone number", () => {
    const input = validateTrackingInput("RA-ORD-0001", "9876543210");
    expect(input.orderNumber).toBe("RA-ORD-0001");
    expect(input.phone).toBe("9876543210");
  });

  it("rejects lookups providing only the last 4 digits to prevent sequential order guessing", () => {
    expect(() => validateTrackingInput("RA-ORD-0001", "3210")).toThrow(
      "full 10-digit matching phone number is required"
    );
  });

  it("cleans phone formatting (dashes, spaces, +91) and validates the 10-digit payload", () => {
    const input = validateTrackingInput("RA-ORD-0002", "+91 98765-43210");
    expect(input.phone.length).toBe(10);
    expect(input.phone).toBe("9876543210");
  });
});
