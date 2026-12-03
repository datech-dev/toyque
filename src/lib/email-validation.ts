import dns from "dns/promises";
import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Please enter a valid email address.");

export interface EmailValidationResult {
  valid: boolean;
  normalizedEmail: string;
  error?: string;
}

export type MxResolver = (domain: string) => Promise<Array<{ exchange: string; priority: number }>>;

const DNS_TIMEOUT_MS = 3500;

/**
 * Validate email syntax and verify that the email domain has active DNS MX records
 * capable of receiving mail.
 */
export async function validateEmailWithMx(
  rawEmail: string,
  resolver: MxResolver = dns.resolveMx
): Promise<EmailValidationResult> {
  const parsed = emailSchema.safeParse(rawEmail);
  if (!parsed.success) {
    return {
      valid: false,
      normalizedEmail: rawEmail.trim().toLowerCase(),
      error: parsed.error.issues[0]?.message || "Please enter a valid email address.",
    };
  }

  const normalizedEmail = parsed.data;
  const atIdx = normalizedEmail.lastIndexOf("@");
  const domain = atIdx >= 0 ? normalizedEmail.slice(atIdx + 1) : "";

  if (!domain || !domain.includes(".")) {
    return {
      valid: false,
      normalizedEmail,
      error: "Please enter an email address with a valid domain.",
    };
  }

  // Skip live external DNS queries inside offline unit/integration test runs unless custom resolver is injected
  if (resolver === dns.resolveMx && (process.env.VITEST || process.env.NODE_ENV === "test")) {
    return { valid: true, normalizedEmail };
  }

  try {
    const records = await Promise.race([
      resolver(domain),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(Object.assign(new Error("DNS timeout"), { code: "ETIMEOUT" })), DNS_TIMEOUT_MS)
      ),
    ]);

    const hasValidExchange =
      Array.isArray(records) &&
      records.some((r) => typeof r.exchange === "string" && r.exchange.trim() !== "" && r.exchange !== ".");

    if (!hasValidExchange) {
      return {
        valid: false,
        normalizedEmail,
        error: `Email domain "${domain}" has no active mail server (missing MX record). Use a real email address like Gmail or configure MX records first.`,
      };
    }

    return { valid: true, normalizedEmail };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (
      code === "ENOTFOUND" ||
      code === "ENODATA" ||
      code === "ENOXDATA" ||
      code === "ESERVFAIL"
    ) {
      return {
        valid: false,
        normalizedEmail,
        error: `Email domain "${domain}" cannot receive email (no valid MX records found). Please check the spelling or use a valid email address.`,
      };
    }

    // Transient DNS timeout / temporary offline network: don't brick signup on temporary DNS hiccup
    console.warn(`[Email MX Check] Transient DNS warning for ${domain}:`, code || err);
    return { valid: true, normalizedEmail };
  }
}

