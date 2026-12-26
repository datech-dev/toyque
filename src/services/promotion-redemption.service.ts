import { CouponRedemptionStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ConflictError } from "@/lib/errors";
import type { ComputedDiscountResult } from "@/services/promotion-discount-engine.service";

/**
 * Create a PENDING_PAYMENT coupon redemption record inside an order transaction.
 * Locks the coupon row with SELECT ... FOR UPDATE to prevent concurrent race
 * conditions on limited-use coupons. Never marks a coupon as REDEEMED simply
 * because a customer clicked Apply or initiated payment.
 */
export async function createPendingRedemptionInTx(
  tx: Prisma.TransactionClient,
  params: {
    couponId: string;
    orderId: string;
    customerId: string;
    discountResult: ComputedDiscountResult;
    grossOrderValue: number;
    netOrderValue: number;
    isFirstOrder: boolean;
    idempotencyKey?: string;
  }
) {
  const {
    couponId,
    orderId,
    customerId,
    discountResult,
    grossOrderValue,
    netOrderValue,
    isFirstOrder,
    idempotencyKey,
  } = params;

  // Idempotency: if already recorded for this (couponId, orderId), return existing
  const existing = await tx.couponRedemption.findUnique({
    where: {
      couponId_orderId: { couponId, orderId },
    },
  });
  if (existing) {
    return existing;
  }

  // Row-level lock on coupon to prevent race conditions under concurrent checkouts
  const lockedRows = await tx.$queryRaw<
    Array<{ id: string; usage_limit: number | null; usage_limit_per_customer: number | null; code: string }>
  >`
    SELECT id, usage_limit, usage_limit_per_customer, code
    FROM coupons
    WHERE id = ${couponId}
    FOR UPDATE
  `;

  const locked = lockedRows[0];
  if (!locked) {
    throw new ConflictError("Coupon is no longer available.");
  }

  // Count authoritative active redemptions (REDEEMED + active PENDING_PAYMENT)
  if (locked.usage_limit !== null) {
    const activeCount = await tx.couponRedemption.count({
      where: {
        couponId,
        status: {
          in: [
            CouponRedemptionStatus.REDEEMED,
            CouponRedemptionStatus.PENDING_PAYMENT,
          ],
        },
      },
    });
    if (activeCount >= locked.usage_limit) {
      throw new ConflictError(
        `Coupon ${locked.code} has reached its maximum usage limit.`
      );
    }
  }

  if (locked.usage_limit_per_customer !== null) {
    const customerCount = await tx.couponRedemption.count({
      where: {
        couponId,
        customerId,
        status: {
          in: [
            CouponRedemptionStatus.REDEEMED,
            CouponRedemptionStatus.PENDING_PAYMENT,
          ],
        },
      },
    });
    if (customerCount >= locked.usage_limit_per_customer) {
      throw new ConflictError(
        `You have already reached the usage limit for coupon ${locked.code}.`
      );
    }
  }

  const redemption = await tx.couponRedemption.create({
    data: {
      couponId,
      orderId,
      customerId,
      status: CouponRedemptionStatus.PENDING_PAYMENT,
      discountAmount: discountResult.discountAmount + discountResult.shippingDiscountAmount,
      grossOrderValue,
      netOrderValue,
      isFirstOrder,
      idempotencyKey: idempotencyKey ?? `${couponId}:${orderId}`,
    },
  });

  // Store immutable historical snapshot in order_discount_details
  await tx.orderDiscountDetail.create({
    data: {
      orderId,
      couponId,
      couponCode: discountResult.code,
      promotionName: discountResult.name,
      promotionType: discountResult.promotionType,
      discountType: discountResult.discountType,
      discountValue: discountResult.discountValue,
      discountAmount: discountResult.discountAmount + discountResult.shippingDiscountAmount,
      snapshotJson: {
        eligibleSubtotal: discountResult.eligibleSubtotal,
        eligibleQuantity: discountResult.eligibleQuantity,
        itemDiscount: discountResult.discountAmount,
        shippingDiscount: discountResult.shippingDiscountAmount,
      },
    },
  });

  return redemption;
}

/**
 * Mark all pending coupon redemptions for an order as REDEEMED after verified
 * payment confirmation, and sync the authoritative coupon.usedCount atomically.
 */
export async function markOrderRedemptionsPaidInTx(
  tx: Prisma.TransactionClient,
  orderId: string
) {
  const pending = await tx.couponRedemption.findMany({
    where: {
      orderId,
      status: CouponRedemptionStatus.PENDING_PAYMENT,
    },
  });

  for (const r of pending) {
    await tx.couponRedemption.update({
      where: { id: r.id },
      data: {
        status: CouponRedemptionStatus.REDEEMED,
        redeemedAt: new Date(),
      },
    });

    const totalRedeemed = await tx.couponRedemption.count({
      where: {
        couponId: r.couponId,
        status: CouponRedemptionStatus.REDEEMED,
      },
    });

    await tx.coupon.update({
      where: { id: r.couponId },
      data: { usedCount: totalRedeemed },
    });

    await tx.customerCouponAssignment.updateMany({
      where: {
        customerId: r.customerId,
        couponId: r.couponId,
        usedAt: null,
      },
      data: { usedAt: new Date() },
    });
  }
}

/**
 * Release coupon redemptions on payment failure, order cancellation, or refund.
 * Re-syncs coupon.usedCount so failed/cancelled orders never permanently consume usage.
 */
export async function releaseOrderRedemptions(
  orderId: string,
  newStatus: "FAILED" | "CANCELLED" | "REFUNDED",
  reason?: string
) {
  return prisma.$transaction(async (tx) => {
    const redemptions = await tx.couponRedemption.findMany({
      where: {
        orderId,
        status: {
          in: [
            CouponRedemptionStatus.PENDING_PAYMENT,
            CouponRedemptionStatus.REDEEMED,
          ],
        },
      },
    });

    for (const r of redemptions) {
      await tx.couponRedemption.update({
        where: { id: r.id },
        data: {
          status: CouponRedemptionStatus[newStatus],
          failureReason: reason ?? null,
          releasedAt: new Date(),
        },
      });

      const totalRedeemed = await tx.couponRedemption.count({
        where: {
          couponId: r.couponId,
          status: CouponRedemptionStatus.REDEEMED,
        },
      });

      await tx.coupon.update({
        where: { id: r.couponId },
        data: { usedCount: totalRedeemed },
      });
    }
  });
}
