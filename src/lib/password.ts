import { z } from "zod";

export const PASSWORD_MIN_LENGTH = 8;

export interface PasswordChecks {
  minLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
}

export function getPasswordChecks(password: string): PasswordChecks {
  return {
    minLength: password.length >= PASSWORD_MIN_LENGTH,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  };
}

export function isStrongPassword(password: string): boolean {
  const c = getPasswordChecks(password);
  return c.minLength && c.hasUppercase && c.hasLowercase && c.hasNumber && c.hasSpecial;
}

export function getPasswordStrengthError(password: string): string | null {
  const c = getPasswordChecks(password);
  if (!c.minLength) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`;
  }
  if (!c.hasUppercase) {
    return "Password must include at least one uppercase letter (A-Z).";
  }
  if (!c.hasLowercase) {
    return "Password must include at least one lowercase letter (a-z).";
  }
  if (!c.hasNumber) {
    return "Password must include at least one number (0-9).";
  }
  if (!c.hasSpecial) {
    return "Password must include at least one special character (e.g. !@#$%).";
  }
  return null;
}

export const strongPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`)
  .regex(/[A-Z]/, "Password must include at least one uppercase letter (A-Z).")
  .regex(/[a-z]/, "Password must include at least one lowercase letter (a-z).")
  .regex(/[0-9]/, "Password must include at least one number (0-9).")
  .regex(/[^A-Za-z0-9]/, "Password must include at least one special character (e.g. !@#$%).");

/**
 * Generate a strong random password satisfying all policy checks.
 * Intended for client-side staff setup helpers and admin resets.
 */
export function generateStrongPassword(length: number = 14): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const special = "!@#$%&*?";
  const all = upper + lower + digits + special;

  const pick = (chars: string) => chars[Math.floor(Math.random() * chars.length)];
  const chars = [pick(upper), pick(lower), pick(digits), pick(special)];
  while (chars.length < Math.max(length, PASSWORD_MIN_LENGTH)) {
    chars.push(pick(all));
  }

  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join("");
}

