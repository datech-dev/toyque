export interface CalculatedChildAge {
  years: number;
  months: number;
  totalMonths: number;
  formatted: string;
}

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
