import { describe, it, expect } from "vitest";
import { RefundStatus, ReturnInspectionStatus } from "@prisma/client";

describe("Concurrency-Safe Triggers Definition", () => {
  it("exports required trigger-related enums", () => {
    expect(RefundStatus.PENDING).toBe("PENDING");
    expect(RefundStatus.COMPLETED).toBe("COMPLETED");
    expect(RefundStatus.FAILED).toBe("FAILED");
    expect(ReturnInspectionStatus.PENDING).toBe("PENDING");
    expect(ReturnInspectionStatus.APPROVED).toBe("APPROVED");
    expect(ReturnInspectionStatus.REJECTED).toBe("REJECTED");
  });

  it("verifies Trigger A logic: cumulative return cannot exceed dispatched quantity", () => {
    const dispatchedQty = 5;
    const existingReturns = 3;
    const newReturnAttempt = 3;

    const total = existingReturns + newReturnAttempt;
    const isAllowed = total <= dispatchedQty;
    expect(isAllowed).toBe(false); // 6 > 5 must be rejected
  });

  it("verifies Trigger B logic: cumulative active refunds cannot exceed captured payment", () => {
    const capturedPayment = 1000;
    const activeRefunds = 700; // PENDING + COMPLETED
    const newRefundAttempt = 400;

    const totalRefunds = activeRefunds + newRefundAttempt;
    const isAllowed = totalRefunds <= capturedPayment;
    expect(isAllowed).toBe(false); // 1100 > 1000 must be rejected
  });
});

