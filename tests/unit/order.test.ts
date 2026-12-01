import { describe, it, expect } from "vitest";
import {
  orderCreateSchema,
  orderStatusUpdateSchema,
  orderChannelEnum,
  orderStatusEnum,
  paymentStatusEnum,
} from "@/lib/validations/order";

describe("Orders & Omnichannel Booking Engine Validation", () => {
  it("should validate a complete Ruha Aura multi-item order with shipping address", () => {
    const validOrder = {
      channel: "WEBSITE_DIRECT" as const,
      customerId: "cust-12345",
      items: [
        {
          variantId: "var-toy-01",
          quantity: 2,
        },
        {
          variantId: "var-bow-02",
          quantity: 1,
        },
      ],
      shippingAddress: {
        recipientName: "Priya Sundaram",
        phone: "9876543210",
        line1: "42 Cathedral Road",
        city: "Chennai",
        state: "Tamil Nadu",
        pincode: "600086",
      },
      paymentMethod: "ONLINE_GATEWAY" as const,
      marketingConsent: true,
      transactionalConsent: true,
    };

    const parsed = orderCreateSchema.safeParse(validOrder);
    expect(parsed.success).toBe(true);
  });

  it("should reject order with empty items array", () => {
    const invalidOrder = {
      customerId: "cust-12345",
      items: [],
      shippingAddress: {
        recipientName: "Priya Sundaram",
        phone: "9876543210",
        line1: "42 Cathedral Road",
        city: "Chennai",
        state: "Tamil Nadu",
        pincode: "600086",
      },
    };

    const parsed = orderCreateSchema.safeParse(invalidOrder);
    expect(parsed.success).toBe(false);
  });

  it("should validate retail order lifecycle status transitions", () => {
    const validStatuses = [
      "PENDING_PAYMENT",
      "CONFIRMED",
      "PACKED",
      "DISPATCHED",
      "DELIVERED",
      "RETURN_PENDING",
      "RETURNED",
      "CANCELLED",
    ];

    for (const status of validStatuses) {
      const parsed = orderStatusUpdateSchema.safeParse({ status });
      expect(parsed.success).toBe(true);
    }
  });

  it("should validate supported omnichannel channels", () => {
    const channels = [
      "WEBSITE_DIRECT",
      "AMAZON_INDIA",
      "MEESHO",
      "WHATSAPP_CONCIERGE",
      "INSTAGRAM_MANUAL",
      "POS_STORE",
    ];

    for (const ch of channels) {
      const parsed = orderChannelEnum.safeParse(ch);
      expect(parsed.success).toBe(true);
    }
  });

  it("should validate supported payment statuses including UNPAID_COD", () => {
    const statuses = [
      "PENDING",
      "AUTHORIZED",
      "PAID",
      "PARTIALLY_REFUNDED",
      "REFUNDED",
      "FAILED",
      "UNPAID_COD",
    ];

    for (const st of statuses) {
      const parsed = paymentStatusEnum.safeParse(st);
      expect(parsed.success).toBe(true);
    }
  });
});
