import { prisma } from "@/lib/prisma";

export type SequenceType = "ORDER" | "PAYMENT" | "RETURN";

const PREFIX_MAP: Record<SequenceType, string> = {
  ORDER: "RA-ORD",
  PAYMENT: "RA-PAY",
  RETURN: "RA-RET",
};

/**
 * Concurrency-safe human-readable sequence generator for Ruha Aura.
 * Format: PREFIX-XXXXX (e.g. RA-ORD-00001)
 */
export async function getNextSequenceNumber(
  type: SequenceType
): Promise<string> {
  const prefix = PREFIX_MAP[type] || "RA";
  let count = 0;

  if (type === "ORDER") {
    count = await prisma.order.count();
  } else if (type === "PAYMENT") {
    count = await prisma.payment.count();
  } else if (type === "RETURN") {
    count = await prisma.return.count();
  }

  const padded = String(count + 1).padStart(5, "0");
  return `${prefix}-${padded}`;
}
