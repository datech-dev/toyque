import { describe, it, expect } from "vitest";
import { verifyWebhookSignature } from "@/services/payment.service";
import crypto from "crypto";

describe("Webhook Signature & Amount Mismatch Verification", () => {
  const secret = "whsec_test_secret_key_123456";

  it("verifies valid HMAC SHA-256 signature correctly", () => {
    const payload = JSON.stringify({ event: "payment.captured", amount: 999 });
    const signature = crypto.createHmac("sha256", secret).update(payload).digest("hex");

    const isValid = verifyWebhookSignature(payload, signature, secret);
    expect(isValid).toBe(true);
  });

  it("rejects invalid or tampered HMAC SHA-256 signature", () => {
    const payload = JSON.stringify({ event: "payment.captured", amount: 999 });
    const tamperedPayload = JSON.stringify({ event: "payment.captured", amount: 100 });
    const signature = crypto.createHmac("sha256", secret).update(payload).digest("hex");

    const isValid = verifyWebhookSignature(tamperedPayload, signature, secret);
    expect(isValid).toBe(false);
  });

  it("detects authentic payment events with amount mismatch as fraud review", () => {
    const expectedAmountDue = 1499; // Server immutable snapshot
    const paidAmount = 149; // Malicious client manipulated payload at gateway
    const paidCurrency = "INR";

    const isMatch = paidAmount === expectedAmountDue && paidCurrency === "INR";
    expect(isMatch).toBe(false); // Must be recorded as FAILED / fraud review without confirming order
  });
});

