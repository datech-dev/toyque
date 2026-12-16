import { describe, it, expect } from "vitest";
import { calculateChildAge } from "@/lib/child-age";
import {
  customerRegisterSchema,
  customerChildSchema,
  structuredAddressSchema,
  normalizeMobileNumber,
} from "@/lib/validations/customer-account";
import { composeAddressLines } from "@/services/customer-account.service";

describe("Child Age Dynamic Calculation", () => {
  const ref = new Date("2026-12-16T00:00:00Z");

  it("calculates years and months accurately", () => {
    const age = calculateChildAge(new Date("2023-08-10T00:00:00Z"), ref);
    expect(age.years).toBe(3);
    expect(age.months).toBe(4);
    expect(age.totalMonths).toBe(40);
    expect(age.formatted).toBe("3 years, 4 months");
  });

  it("formats infants under 1 year in months", () => {
    const age = calculateChildAge(new Date("2026-05-01T00:00:00Z"), ref);
    expect(age.years).toBe(0);
    expect(age.months).toBe(7);
    expect(age.formatted).toBe("7 months");
  });

  it("formats newborns under 1 month", () => {
    const age = calculateChildAge(new Date("2026-12-01T00:00:00Z"), ref);
    expect(age.years).toBe(0);
    expect(age.months).toBe(0);
    expect(age.formatted).toBe("Newborn (< 1 month)");
  });

  it("handles exact year boundary", () => {
    const age = calculateChildAge(new Date("2025-12-16T00:00:00Z"), ref);
    expect(age.years).toBe(1);
    expect(age.months).toBe(0);
    expect(age.formatted).toBe("1 year");
  });
});

describe("Customer Registration & Profile Validation", () => {
  it("normalizes +91 and 91 prefixes to 10-digit Indian mobile numbers", () => {
    expect(normalizeMobileNumber("+91 98401 23456")).toBe("9840123456");
    expect(normalizeMobileNumber("919840123456")).toBe("9840123456");
  });

  it("accepts valid customer registration with optional gender and DOB", () => {
    const parsed = customerRegisterSchema.safeParse({
      fullName: "Ananya Sharma",
      mobileNumber: "+91 9840123456",
      email: "Ananya@Example.com",
      password: "StrongPassword@123",
      gender: "FEMALE",
      dateOfBirth: "1992-05-14",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.mobileNumber).toBe("9840123456");
      expect(parsed.data.email).toBe("ananya@example.com");
      expect(parsed.data.gender).toBe("FEMALE");
    }
  });

  it("rejects invalid mobile numbers and weak passwords", () => {
    const badPhone = customerRegisterSchema.safeParse({
      fullName: "Ananya Sharma",
      mobileNumber: "12345",
      email: "ananya@example.com",
      password: "StrongPassword@123",
    });
    expect(badPhone.success).toBe(false);

    const weakPwd = customerRegisterSchema.safeParse({
      fullName: "Ananya Sharma",
      mobileNumber: "9840123456",
      email: "ananya@example.com",
      password: "weak",
    });
    expect(weakPwd.success).toBe(false);
  });
});

describe("Child Profile Validation", () => {
  it("allows optional childName and gender when dateOfBirth is provided", () => {
    const parsed = customerChildSchema.safeParse({
      dateOfBirth: "2022-03-15",
      parentalConsentGiven: true,
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects future child dates of birth", () => {
    const parsed = customerChildSchema.safeParse({
      childName: "Future Kid",
      dateOfBirth: "2035-01-01",
    });
    expect(parsed.success).toBe(false);
  });
});

describe("Structured Delivery Address Validation", () => {
  const validAddress = {
    recipientName: "Rohan Verma",
    mobileNumber: "9840123456",
    alternateMobileNumber: "9840123457",
    houseFlatNumber: "Flat 4B",
    buildingName: "Sunshine Residency",
    street: "2nd Cross Street",
    locality: "Adyar",
    landmark: "Near Central Park",
    addressInstructions: "Call before delivery",
    pincode: "600020",
    city: "Chennai",
    district: "Chennai",
    state: "Tamil Nadu",
    country: "India",
    addressType: "HOME" as const,
    isDefault: true,
  };

  it("validates a complete structured address", () => {
    const parsed = structuredAddressSchema.safeParse(validAddress);
    expect(parsed.success).toBe(true);
  });

  it("requires customAddressLabel when addressType is OTHER", () => {
    const missingLabel = structuredAddressSchema.safeParse({
      ...validAddress,
      addressType: "OTHER",
      customAddressLabel: "",
    });
    expect(missingLabel.success).toBe(false);

    const withLabel = structuredAddressSchema.safeParse({
      ...validAddress,
      addressType: "OTHER",
      customAddressLabel: "Grandma House",
    });
    expect(withLabel.success).toBe(true);
  });

  it("rejects invalid Indian PIN codes", () => {
    const zeroStart = structuredAddressSchema.safeParse({
      ...validAddress,
      pincode: "012345",
    });
    expect(zeroStart.success).toBe(false);
  });

  it("composes legacy line1 and line2 from structured fields", () => {
    const composed = composeAddressLines({
      houseFlatNumber: "Flat 4B",
      buildingName: "Sunshine Residency",
      street: "2nd Cross Street",
      locality: "Adyar",
      landmark: "Central Park",
    });
    expect(composed.line1).toBe("Flat 4B, Sunshine Residency, 2nd Cross Street");
    expect(composed.line2).toBe("Adyar, Near Central Park");
  });
});
