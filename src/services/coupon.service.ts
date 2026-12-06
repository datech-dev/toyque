import { prisma } from "@/lib/prisma";
import { CouponDiscountType, Prisma } from "@prisma/client";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";

export interface CouponValidationResult {
  couponId: string;
  code: string;
  discountType: CouponDiscountType;
  discountValue: number;
  discountAmount: number;
  description: string | null;
}

/**
 * Pure discount calculation helper (used by service and unit tests).
 */
export function computeCouponDiscount(params: {
  discountType: CouponDiscountType;
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount?: number | null;
  subtotal: number;
}): number {
  const { discountType, discountValue, minOrderAmount, maxDiscountAmount, subtotal } = params;
  if (subtotal < minOrderAmount || subtotal <= 0) {
    return 0;
  }

  let discount = 0;
  if (discountType === CouponDiscountType.PERCENTAGE) {
    discount = (subtotal * discountValue) / 100;
    if (maxDiscountAmount !== null && maxDiscountAmount !== undefined && maxDiscountAmount > 0) {
      discount = Math.min(discount, maxDiscountAmount);
    }
  } else {
    discount = discountValue;
  }

  return Math.round(Math.min(subtotal, Math.max(0, discount)) * 100) / 100;
}

/**
 * Validate a coupon code server-side against subtotal, expiry, and usage limits.
 */
export async function validateCouponCode(
  rawCode: string,
  subtotal: number,
  tx?: Prisma.TransactionClient
): Promise<CouponValidationResult> {
  const client = tx || prisma;
  const code = rawCode.trim().toUpperCase();

  if (!code) {
    throw new ValidationError("Please enter a coupon code.");
  }

  const coupon = await client.coupon.findUnique({
    where: { code },
  });

  if (!coupon || !coupon.isActive) {
    throw new NotFoundError("Coupon", code);
  }

  if (coupon.expiresAt && coupon.expiresAt <= new Date()) {
    throw new ValidationError(`Coupon ${code} has expired.`);
  }

  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    throw new ConflictError(`Coupon ${code} has reached its maximum usage limit.`);
  }

  const minOrder = Number(coupon.minOrderAmount);
  if (subtotal < minOrder) {
    throw new ValidationError(
      `Minimum order value of ₹${minOrder.toFixed(0)} is required for coupon ${code}.`
    );
  }

  const discountValue = Number(coupon.discountValue);
  const maxDiscount = coupon.maxDiscountAmount ? Number(coupon.maxDiscountAmount) : null;

  const discountAmount = computeCouponDiscount({
    discountType: coupon.discountType,
    discountValue,
    minOrderAmount: minOrder,
    maxDiscountAmount: maxDiscount,
    subtotal,
  });

  return {
    couponId: coupon.id,
    code: coupon.code,
    discountType: coupon.discountType,
    discountValue,
    discountAmount,
    description: coupon.description,
  };
}

/**
 * Atomically increment coupon usage inside an order transaction.
 */
export async function redeemCouponInTx(
  code: string,
  subtotal: number,
  tx: Prisma.TransactionClient
): Promise<CouponValidationResult> {
  const validated = await validateCouponCode(code, subtotal, tx);

  const updated = await tx.coupon.updateMany({
    where: {
      id: validated.couponId,
      isActive: true,
      OR: [
        { usageLimit: null },
        { usedCount: { lt: prisma.coupon.fields.usageLimit as any } },
      ],
    },
    data: {
      usedCount: { increment: 1 },
    },
  });

  // Fallback check if usageLimit was set and race occurred
  if (updated.count === 0) {
    const fresh = await tx.coupon.findUnique({ where: { id: validated.couponId } });
    if (!fresh || (fresh.usageLimit !== null && fresh.usedCount >= fresh.usageLimit)) {
      throw new ConflictError(`Coupon ${validated.code} has reached its usage limit.`);
    }
    await tx.coupon.update({
      where: { id: validated.couponId },
      data: { usedCount: { increment: 1 } },
    });
  }

  return validated;
}

export async function listCoupons() {
  const coupons = await prisma.coupon.findMany({
    orderBy: { createdAt: "desc" },
  });
  return coupons.map((c) => ({
    ...c,
    discountValue: Number(c.discountValue),
    minOrderAmount: Number(c.minOrderAmount),
    maxDiscountAmount: c.maxDiscountAmount ? Number(c.maxDiscountAmount) : null,
  }));
}

export async function createCoupon(input: {
  code: string;
  description?: string;
  discountType: CouponDiscountType;
  discountValue: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number | null;
  usageLimit?: number | null;
  expiresAt?: Date | null;
}) {
  const normalized = input.code.trim().toUpperCase();
  if (!normalized || normalized.length < 3) {
    throw new ValidationError("Coupon code must be at least 3 characters.");
  }
  if (input.discountValue <= 0) {
    throw new ValidationError("Discount value must be greater than 0.");
  }
  if (input.discountType === CouponDiscountType.PERCENTAGE && input.discountValue > 90) {
    throw new ValidationError("Percentage discount cannot exceed 90%.");
  }

  return prisma.coupon.create({
    data: {
      code: normalized,
      description: input.description?.trim() || null,
      discountType: input.discountType,
      discountValue: input.discountValue,
      minOrderAmount: input.minOrderAmount ?? 0,
      maxDiscountAmount: input.maxDiscountAmount ?? null,
      usageLimit: input.usageLimit ?? null,
      expiresAt: input.expiresAt ?? null,
      isActive: true,
    },
  });
}

export async function toggleCouponStatus(id: string, isActive: boolean) {
  return prisma.coupon.update({
    where: { id },
    data: { isActive },
  });
}
