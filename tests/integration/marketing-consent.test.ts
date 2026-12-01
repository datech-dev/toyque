import { describe, it, expect } from "vitest";

describe("Pre-Send WhatsApp Consent Verification", () => {
  interface CustomerProfile {
    phone: string;
    transactionalOptIn: boolean;
    marketingOptIn: boolean;
  }

  function evaluateConsentForJob(
    jobType: "WHATSAPP_CONFIRMATION" | "WHATSAPP_DISPATCH" | "WHATSAPP_COMMUNITY_INVITE",
    customer: CustomerProfile | null
  ): { canSend: boolean; cancellationReason?: string } {
    if (!customer) {
      return { canSend: false, cancellationReason: "CUSTOMER_NOT_FOUND" };
    }

    if (
      jobType === "WHATSAPP_CONFIRMATION" ||
      jobType === "WHATSAPP_DISPATCH"
    ) {
      if (!customer.transactionalOptIn) {
        return { canSend: false, cancellationReason: "CONSENT_REVOKED" };
      }
      return { canSend: true };
    }

    if (jobType === "WHATSAPP_COMMUNITY_INVITE") {
      if (!customer.marketingOptIn) {
        return { canSend: false, cancellationReason: "CONSENT_REVOKED" };
      }
      return { canSend: true };
    }

    return { canSend: false };
  }

  it("permits transactional dispatch notification when customer has transactionalOptIn=true", () => {
    const customer: CustomerProfile = {
      phone: "9876543210",
      transactionalOptIn: true,
      marketingOptIn: false,
    };

    const result = evaluateConsentForJob("WHATSAPP_DISPATCH", customer);
    expect(result.canSend).toBe(true);
  });

  it("cancels delayed transactional message if consent was revoked between scheduling and execution", () => {
    // Customer opted in at checkout, but sent 'STOP' via WhatsApp 5 minutes later
    const customer: CustomerProfile = {
      phone: "9876543210",
      transactionalOptIn: false, // Revoked
      marketingOptIn: false,
    };

    const result = evaluateConsentForJob("WHATSAPP_DISPATCH", customer);
    expect(result.canSend).toBe(false);
    expect(result.cancellationReason).toBe("CONSENT_REVOKED");
  });

  it("cancels marketing community invite if marketingOptIn is false", () => {
    const customer: CustomerProfile = {
      phone: "9876543210",
      transactionalOptIn: true,
      marketingOptIn: false, // Unchecked marketing checkbox
    };

    const result = evaluateConsentForJob("WHATSAPP_COMMUNITY_INVITE", customer);
    expect(result.canSend).toBe(false);
    expect(result.cancellationReason).toBe("CONSENT_REVOKED");
  });
});

