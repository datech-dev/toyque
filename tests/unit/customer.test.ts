import { describe, it, expect } from "vitest";
import {
  customerCreateSchema,
  customerSearchSchema,
} from "@/lib/validations/customer";

describe("Customer CRM Validation & Business Logic", () => {
  it("should validate a complete Ruha Aura customer profile with addresses and opt-ins", () => {
    const validCustomer = {
      fullName: "Priya Sundaram",
      phone: "9876543210",
      whatsappNumber: "9876543210",
      email: "priya@example.com",
      transactionalOptIn: true,
      marketingOptIn: true,
      vipCommunityJoined: false,
      addresses: [
        {
          recipientName: "Priya Sundaram",
          phone: "9876543210",
          line1: "42 Cathedral Road",
          city: "Chennai",
          state: "Tamil Nadu",
          pincode: "600086",
          isDefault: true,
        },
      ],
    };

    const parsed = customerCreateSchema.safeParse(validCustomer);
    expect(parsed.success).toBe(true);
  });

  it("should reject invalid Indian phone numbers", () => {
    const invalidCustomer = {
      fullName: "Ananya Krishnan",
      phone: "12345", // invalid
    };

    const parsed = customerCreateSchema.safeParse(invalidCustomer);
    expect(parsed.success).toBe(false);
  });

  it("should parse customer search and sort query parameters", () => {
    const query = {
      search: "priya",
      page: "2",
      pageSize: "25",
      sortBy: "lifetimeValue",
      sortOrder: "desc",
    };

    const parsed = customerSearchSchema.safeParse(query);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.page).toBe(2);
      expect(parsed.data.pageSize).toBe(25);
      expect(parsed.data.sortBy).toBe("lifetimeValue");
    }
  });

  it("should allow customer profile with required fullName and phone", () => {
    const minimal = {
      fullName: "Divya Ramesh",
      phone: "9123456789",
    };

    const parsed = customerCreateSchema.safeParse(minimal);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.fullName).toBe("Divya Ramesh");
      expect(parsed.data.transactionalOptIn).toBe(false);
      expect(parsed.data.marketingOptIn).toBe(false);
    }
  });
});
