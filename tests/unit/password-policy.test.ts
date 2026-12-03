import { describe, it, expect } from "vitest";
import {
  getPasswordChecks,
  getPasswordStrengthError,
  isStrongPassword,
  generateStrongPassword,
  strongPasswordSchema,
} from "@/lib/password";

describe("Strong Password Policy & Generator", () => {
  it("rejects weak or legacy passwords", () => {
    expect(isStrongPassword("admin123")).toBe(false);
    expect(isStrongPassword("password")).toBe(false);
    expect(isStrongPassword("Abcdefg1")).toBe(false); // missing special char
    expect(isStrongPassword("abcdef1!")).toBe(false); // missing uppercase
    expect(getPasswordStrengthError("admin123")).toBeTruthy();
    expect(strongPasswordSchema.safeParse("admin123").success).toBe(false);
  });

  it("accepts strong passwords meeting all 5 criteria", () => {
    const checks = getPasswordChecks("RuhaAura@2026!");
    expect(checks.minLength).toBe(true);
    expect(checks.hasUppercase).toBe(true);
    expect(checks.hasLowercase).toBe(true);
    expect(checks.hasNumber).toBe(true);
    expect(checks.hasSpecial).toBe(true);
    expect(isStrongPassword("RuhaAura@2026!")).toBe(true);
    expect(strongPasswordSchema.safeParse("RuhaAura@2026!").success).toBe(true);
  });

  it("generates passwords that always satisfy strongPasswordSchema", () => {
    for (let i = 0; i < 10; i++) {
      const generated = generateStrongPassword();
      expect(generated.length).toBeGreaterThanOrEqual(14);
      expect(strongPasswordSchema.safeParse(generated).success).toBe(true);
    }
  });
});

