import { z } from "zod";
import { strongPasswordSchema } from "@/lib/password";

/**
 * Normalize an Indian mobile number to its 10-digit canonical form.
 * Accepts 10 digits or +91 / 91 prefix.
 */
export function normalizeMobileNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  return digits;
}

export const indianMobileSchema = z
  .string()
  .trim()
  .transform(normalizeMobileNumber)
  .refine((val) => /^[6-9]\d{9}$/.test(val), {
    message: "Please enter a valid 10-digit Indian mobile number.",
  });

export const optionalIndianMobileSchema = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((val) => {
    if (!val) return null;
    const trimmed = val.trim();
    if (!trimmed) return null;
    return normalizeMobileNumber(trimmed);
  })
  .refine((val) => val === null || /^[6-9]\d{9}$/.test(val), {
    message: "Please enter a valid 10-digit alternate mobile number.",
  });

export const customerGenderSchema = z.enum(["MALE", "FEMALE", "PREFER_NOT_TO_SAY"]);
export const childGenderSchema = z.enum(["BOY", "GIRL", "PREFER_NOT_TO_SAY"]);
export const addressTypeSchema = z.enum(["HOME", "WORK", "OTHER"]);

const optionalDobSchema = z
  .union([z.string(), z.date(), z.null(), z.undefined()])
  .transform((val) => {
    if (!val || (typeof val === "string" && !val.trim())) return null;
    const d = val instanceof Date ? val : new Date(val);
    return Number.isNaN(d.getTime()) ? "INVALID" : d;
  })
  .refine((val) => val !== "INVALID", {
    message: "Please enter a valid date of birth.",
  })
  .refine((val) => val === null || (val instanceof Date && val <= new Date()), {
    message: "Date of birth cannot be in the future.",
  });

const optionalEmailSchema = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((val) => {
    if (!val) return null;
    const trimmed = val.trim().toLowerCase();
    return trimmed ? trimmed : null;
  })
  .refine(
    (val) => val === null || z.string().email().safeParse(val).success,
    { message: "Please enter a valid email address." }
  );

export const customerRegisterSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(100, "Full name must be under 100 characters."),
  mobileNumber: indianMobileSchema,
  email: optionalEmailSchema.optional(),
  password: strongPasswordSchema,
  gender: customerGenderSchema.optional().nullable(),
  dateOfBirth: optionalDobSchema.optional(),
});

export const customerProfileUpdateSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(100, "Full name must be under 100 characters."),
  mobileNumber: indianMobileSchema,
  email: optionalEmailSchema.optional(),
  gender: customerGenderSchema.optional().nullable(),
  dateOfBirth: optionalDobSchema.optional(),
});

export const customerChildSchema = z.object({
  childName: z
    .union([z.string(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v && v.trim() ? v.trim() : null))
    .refine((v) => v === null || v.length <= 80, {
      message: "Child name must be under 80 characters.",
    }),
  gender: childGenderSchema.optional().nullable(),
  dateOfBirth: z
    .union([z.string(), z.date()])
    .transform((val) => (val instanceof Date ? val : new Date(val)))
    .refine((d) => !Number.isNaN(d.getTime()), {
      message: "Please provide a valid date of birth.",
    })
    .refine((d) => d <= new Date(), {
      message: "Child date of birth cannot be in the future.",
    })
    .refine((d) => d >= new Date("1995-01-01"), {
      message: "Please enter a valid child date of birth.",
    }),
  parentalConsentGiven: z.boolean().optional().default(true),
  interestCategoryIds: z
    .array(z.string().trim().min(1))
    .max(12, "You can select up to 12 toy interest categories.")
    .optional()
    .default([]),
});

const optionalCoordSchema = (min: number, max: number, label: string) =>
  z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .transform((v) => {
      if (v === null || v === undefined || (typeof v === "string" && !v.trim())) return null;
      const n = typeof v === "number" ? v : Number(v);
      return Number.isFinite(n) ? n : "INVALID";
    })
    .refine((v) => v !== "INVALID", { message: `${label} must be a valid number.` })
    .refine((v) => v === null || (typeof v === "number" && v >= min && v <= max), {
      message: `${label} must be between ${min} and ${max}.`,
    });

export const structuredAddressSchema = z
  .object({
    recipientName: z
      .string()
      .trim()
      .min(2, "Recipient full name must be at least 2 characters.")
      .max(120, "Recipient name is too long."),
    mobileNumber: indianMobileSchema,
    alternateMobileNumber: optionalIndianMobileSchema.optional(),
    houseFlatNumber: z
      .string()
      .trim()
      .min(1, "House / Flat / Door number is required.")
      .max(80, "House / Flat number is too long."),
    buildingName: z
      .union([z.string(), z.null(), z.undefined()])
      .optional()
      .transform((v) => (v && v.trim() ? v.trim() : null)),
    street: z
      .string()
      .trim()
      .min(2, "Street / Road name is required.")
      .max(150, "Street name is too long."),
    locality: z
      .string()
      .trim()
      .min(2, "Area / Locality is required.")
      .max(150, "Area / Locality is too long."),
    landmark: z
      .union([z.string(), z.null(), z.undefined()])
      .optional()
      .transform((v) => (v && v.trim() ? v.trim() : null)),
    addressInstructions: z
      .union([z.string(), z.null(), z.undefined()])
      .optional()
      .transform((v) => (v && v.trim() ? v.trim().slice(0, 300) : null)),
    pincode: z
      .string()
      .trim()
      .regex(/^[1-9][0-9]{5}$/, "Please enter a valid 6-digit Indian PIN code."),
    city: z.string().trim().min(2, "City / Town is required.").max(100),
    district: z.string().trim().min(2, "District is required.").max(100),
    state: z.string().trim().min(2, "State is required.").max(100),
    country: z.string().trim().min(2, "Country is required.").max(80).default("India"),
    latitude: optionalCoordSchema(-90, 90, "Latitude").optional(),
    longitude: optionalCoordSchema(-180, 180, "Longitude").optional(),
    addressType: addressTypeSchema.default("HOME"),
    customAddressLabel: z
      .union([z.string(), z.null(), z.undefined()])
      .optional()
      .transform((v) => (v && v.trim() ? v.trim().slice(0, 40) : null)),
    isDefault: z.boolean().optional().default(false),
  })
  .superRefine((data, ctx) => {
    if (data.addressType === "OTHER" && !data.customAddressLabel) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["customAddressLabel"],
        message: "Please enter a custom label for 'Other' address type.",
      });
    }
  });

export type CustomerRegisterInput = z.input<typeof customerRegisterSchema>;
export type CustomerProfileUpdateInput = z.input<typeof customerProfileUpdateSchema>;
export type CustomerChildInput = z.input<typeof customerChildSchema>;
export type StructuredAddressInput = z.input<typeof structuredAddressSchema>;
