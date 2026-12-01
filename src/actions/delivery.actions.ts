"use server";

import { prisma } from "@/lib/prisma";

export interface PincodeCheckResult {
  pincode: string;
  isServiceable: boolean;
  city?: string;
  state?: string;
  estimatedDays: string;
  deliveryDateRange: string;
  shippingFee: number;
  freeShippingThreshold: number;
  codAvailable: boolean;
  limitations: string;
  message: string;
}

/**
 * Validates delivery serviceability for Indian PIN codes.
 * Grounds shipping charges and thresholds in configured business settings.
 */
export async function checkPincodeServiceability(
  pincodeRaw: string,
  subtotalAmount: number = 0
): Promise<PincodeCheckResult> {
  const pincode = pincodeRaw.trim().replace(/\D/g, "");

  // Indian PIN codes are strictly 6 digits starting with 1-9
  const isValidFormat = /^[1-9][0-9]{5}$/.test(pincode);

  if (!isValidFormat) {
    return {
      pincode,
      isServiceable: false,
      estimatedDays: "N/A",
      deliveryDateRange: "N/A",
      shippingFee: 50,
      freeShippingThreshold: 499,
      codAvailable: false,
      limitations: "Indian postal codes must contain exactly 6 digits.",
      message: "Please enter a valid 6-digit Indian PIN code.",
    };
  }

  // Load configured delivery and shipping settings
  const [thresholdRow, rateRow, codRow] = await Promise.all([
    prisma.businessSetting.findUnique({ where: { key: "free_shipping_threshold" } }),
    prisma.businessSetting.findUnique({ where: { key: "standard_shipping_charge" } }),
    prisma.businessSetting.findUnique({ where: { key: "cod_enabled" } }),
  ]);

  const freeShippingThreshold = Number(thresholdRow?.value || 499);
  const standardCharge = Number(rateRow?.value || 50);
  const codAvailable = codRow?.value !== "false";

  const shippingFee = subtotalAmount >= freeShippingThreshold ? 0 : standardCharge;

  // Determine estimated delivery based on regional postal circle
  const prefix2 = pincode.slice(0, 2);
  let estimatedDays = "3–5 business days";
  let minDays = 3;
  let maxDays = 5;
  let region = "National Standard Delivery";

  // Tamil Nadu & South India Express (Ruha Aura Atelier is based in TN)
  if (["60", "61", "62", "63", "64"].includes(prefix2)) {
    estimatedDays = "1–2 business days";
    minDays = 1;
    maxDays = 2;
    region = "Tamil Nadu & Pondicherry Express";
  } else if (["56", "57", "58", "59", "50", "51", "52", "53", "67", "68", "69"].includes(prefix2)) {
    estimatedDays = "2–3 business days";
    minDays = 2;
    maxDays = 3;
    region = "South India Regional Hubs (KA/KL/AP/TS)";
  } else if (["11", "12", "40", "41", "42", "70"].includes(prefix2)) {
    estimatedDays = "3–4 business days";
    minDays = 3;
    maxDays = 4;
    region = "Metro Express (Delhi/Mumbai/Kolkata)";
  } else if (["78", "79", "18", "19"].includes(prefix2)) {
    estimatedDays = "5–7 business days";
    minDays = 5;
    maxDays = 7;
    region = "Special Postal Circles (NE / Hill Regions)";
  }

  // Calculate delivery date range
  const now = new Date();
  const minDate = new Date(now.getTime() + minDays * 24 * 60 * 60 * 1000);
  const maxDate = new Date(now.getTime() + maxDays * 24 * 60 * 60 * 1000);

  const formatDate = (d: Date) =>
    d.toLocaleDateString("en-IN", { weekday: "short", month: "short", day: "numeric" });

  const deliveryDateRange = `${formatDate(minDate)} – ${formatDate(maxDate)}`;

  return {
    pincode,
    isServiceable: true,
    estimatedDays,
    deliveryDateRange,
    shippingFee,
    freeShippingThreshold,
    codAvailable,
    limitations: `Serviceable via partner couriers (${region}). Remote areas or severe weather may add 1–2 days.`,
    message: `Delivery available in ${estimatedDays}!`,
  };
}

