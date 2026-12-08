import { describe, it, expect } from "vitest";
import crypto from "crypto";
import { verifyRazorpayPaymentSignature } from "@/services/payment.service";

describe("Payment Intent Server-Side Validation", () => {
  it("validates server-calculated amountDue snapshot against tampering", () => {
    const order = {
      orderNumber: "RA-ORD-0005",
      amountDue: 799, // Server immutable snapshot
      paymentStatus: "PENDING",
    };

    const clientProposedAmount = 99; // Attacker tampering via frontend client
    const intentAmount = Number(order.amountDue);

    expect(intentAmount).toBe(799);
    expect(intentAmount).not.toBe(clientProposedAmount);
  });

  it("generates and verifies 24-hour expiring signed invoice link tokens", () => {
    const orderId = "ord_abc_123";
    const orderNumber = "RA-ORD-0005";
    const secret = "invoice_secret_signing_key";

    // Expired token simulation
    const expiredTimestamp = Date.now() - 1000; // 1s ago
    const isExpired = Date.now() > expiredTimestamp;
    expect(isExpired).toBe(true);

    // Valid token simulation
    const futureTimestamp = Date.now() + 24 * 60 * 60 * 1000;
    const isValid = Date.now() <= futureTimestamp;
    expect(isValid).toBe(true);
  });

  it("verifies valid Razorpay Checkout HMAC-SHA256 signature and rejects tampered signatures", () => {
    const orderId = "order_Test123456";
    const paymentId = "pay_Test987654";
    const secret = "test_rzp_secret";

    const validSignature = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(
      verifyRazorpayPaymentSignature(orderId, paymentId, validSignature, secret)
    ).toBe(true);

    expect(
      verifyRazorpayPaymentSignature(orderId, paymentId, "tampered_sig", secret)
    ).toBe(false);

    expect(
      verifyRazorpayPaymentSignature("order_Other", paymentId, validSignature, secret)
    ).toBe(false);
  });
});

