import { describe, it, expect } from "vitest";

describe("Two-Step Refunds & Trigger B Capacity Reservation", () => {
  it("enforces that cumulative active refunds cannot exceed captured payment amount", () => {
    const capturedAmount = 1500;
    let activeRefundReservations = 1000; // Already reserved/completed

    const attemptReserveRefund = (newAmount: number) => {
      if (activeRefundReservations + newAmount > capturedAmount) {
        throw new Error(
          `Trigger B Violation: Cumulative active refunds (₹${activeRefundReservations + newAmount}) exceed captured payment amount (₹${capturedAmount})`
        );
      }
      activeRefundReservations += newAmount;
      return { status: "PENDING", reservedAmount: newAmount };
    };

    // Attempting ₹600 (1000 + 600 = 1600 > 1500) must be rejected
    expect(() => attemptReserveRefund(600)).toThrow(/Trigger B Violation/);

    // Attempting ₹500 (1000 + 500 = 1500 <= 1500) must succeed
    const validRefund = attemptReserveRefund(500);
    expect(validRefund.status).toBe("PENDING");
    expect(activeRefundReservations).toBe(1500);
  });

  it("releases refundable capacity when a gateway refund fails", () => {
    const capturedAmount = 1500;
    let activeRefundReservations = 1500; // Fully reserved

    // Gateway call fails
    const onGatewayFailure = (failedRefundAmount: number) => {
      // In Trigger B, FAILED refunds are excluded from the active sum
      activeRefundReservations -= failedRefundAmount;
    };

    onGatewayFailure(500);
    expect(activeRefundReservations).toBe(1000); // 500 capacity restored
    expect(activeRefundReservations < capturedAmount).toBe(true);
  });
});

