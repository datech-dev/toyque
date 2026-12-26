export interface CalculatedChildAge {
  years: number;
  months: number;
  totalMonths: number;
  formatted: string;
}

export type ChildAgeSegmentKey =
  | "INFANT"
  | "BABY"
  | "TODDLER"
  | "EARLY_LEARNING"
  | "PRESCHOOL"
  | "YOUNG_LEARNER"
  | "ADVANCED_LEARNING";

export interface ChildAgeSegmentDefinition {
  key: ChildAgeSegmentKey;
  label: string;
  rangeLabel: string;
  minMonths: number;
  maxMonthsExclusive: number | null;
  productAgeGroups: readonly string[];
}

/**
 * Canonical TOYQUE child age segments used consistently across child profiles,
 * personalised toy recommendations, and customer segmentation.
 */
export const CHILD_AGE_SEGMENTS: readonly ChildAgeSegmentDefinition[] = [
  {
    key: "INFANT",
    label: "Infant",
    rangeLabel: "0–6 months",
    minMonths: 0,
    maxMonthsExclusive: 6,
    productAgeGroups: ["0-2 Years", "0-6 Months", "0-12 Months", "0+ Years"],
  },
  {
    key: "BABY",
    label: "Baby",
    rangeLabel: "6–12 months",
    minMonths: 6,
    maxMonthsExclusive: 12,
    productAgeGroups: ["0-2 Years", "6-12 Months", "0-12 Months", "0+ Years"],
  },
  {
    key: "TODDLER",
    label: "Toddler",
    rangeLabel: "1–2 years",
    minMonths: 12,
    maxMonthsExclusive: 24,
    productAgeGroups: ["0-2 Years", "1-2 Years", "1-3 Years", "0+ Years"],
  },
  {
    key: "EARLY_LEARNING",
    label: "Early Learning",
    rangeLabel: "2–3 years",
    minMonths: 24,
    maxMonthsExclusive: 36,
    productAgeGroups: ["0-2 Years", "2-3 Years", "1-3 Years", "3-5 Years", "2+ Years"],
  },
  {
    key: "PRESCHOOL",
    label: "Preschool",
    rangeLabel: "3–5 years",
    minMonths: 36,
    maxMonthsExclusive: 60,
    productAgeGroups: ["3-5 Years", "3-6 Years", "3+ Years"],
  },
  {
    key: "YOUNG_LEARNER",
    label: "Young Learner",
    rangeLabel: "5–8 years",
    minMonths: 60,
    maxMonthsExclusive: 96,
    productAgeGroups: ["6-8 Years", "5-8 Years", "3-5 Years", "5+ Years", "6+ Years"],
  },
  {
    key: "ADVANCED_LEARNING",
    label: "Advanced Learning",
    rangeLabel: "8+ years",
    minMonths: 96,
    maxMonthsExclusive: null,
    productAgeGroups: ["9+ Years", "8+ Years", "6-8 Years"],
  },
] as const;

/**
 * Determine the reusable age segment for a child from their date of birth.
 */
export function getChildAgeSegment(
  dateOfBirth: Date | string,
  referenceDate: Date = new Date()
): ChildAgeSegmentDefinition {
  const { totalMonths } = calculateChildAge(dateOfBirth, referenceDate);
  const match = CHILD_AGE_SEGMENTS.find(
    (seg) =>
      totalMonths >= seg.minMonths &&
      (seg.maxMonthsExclusive === null || totalMonths < seg.maxMonthsExclusive)
  );
  return match ?? CHILD_AGE_SEGMENTS[CHILD_AGE_SEGMENTS.length - 1];
}

/**
 * Return the child's birthday month (1 = January .. 12 = December) for segmentation.
 */
export function getBirthdayMonth(dateOfBirth: Date | string): number | null {
  const dob = typeof dateOfBirth === "string" ? new Date(dateOfBirth) : dateOfBirth;
  if (Number.isNaN(dob.getTime())) return null;
  return dob.getMonth() + 1;
}

/**
 * Suggested default interest category labels matching TOYQUE's play categories.
 * Used as fallback display hints alongside live ProductCategory records.
 */
export const SUGGESTED_TOY_INTEREST_LABELS = [
  "Educational Toys",
  "Wooden Toys",
  "Musical Toys",
  "Puzzles & Problem Solving",
  "Pretend Play",
  "Building Blocks",
  "Sensory Toys",
  "STEM Toys",
] as const;

/**
 * Dynamically calculate a child's age in years and months from their date of birth.
 * Never persisted statically in the database.
 */
export function calculateChildAge(
  dateOfBirth: Date | string,
  referenceDate: Date = new Date()
): CalculatedChildAge {
  const dob = typeof dateOfBirth === "string" ? new Date(dateOfBirth) : dateOfBirth;
  if (Number.isNaN(dob.getTime()) || dob > referenceDate) {
    return { years: 0, months: 0, totalMonths: 0, formatted: "0 months" };
  }

  let years = referenceDate.getFullYear() - dob.getFullYear();
  let months = referenceDate.getMonth() - dob.getMonth();
  const days = referenceDate.getDate() - dob.getDate();

  if (days < 0) {
    months -= 1;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  years = Math.max(0, years);
  months = Math.max(0, months);
  const totalMonths = years * 12 + months;

  let formatted: string;
  if (years === 0 && months === 0) {
    formatted = "Newborn (< 1 month)";
  } else if (years === 0) {
    formatted = `${months} ${months === 1 ? "month" : "months"}`;
  } else if (months === 0) {
    formatted = `${years} ${years === 1 ? "year" : "years"}`;
  } else {
    formatted = `${years} ${years === 1 ? "year" : "years"}, ${months} ${
      months === 1 ? "month" : "months"
    }`;
  }

  return { years, months, totalMonths, formatted };
}

export const INDIAN_STATES_AND_UTS = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
] as const;

export const SUPPORTED_COUNTRIES = ["India"] as const;
