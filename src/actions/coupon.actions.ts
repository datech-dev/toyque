"use server";

import { revalidatePath } from "next/cache";
import { CouponDiscountType } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import {
  createCoupon,
  listCoupons,
  toggleCouponStatus,
  validateCouponCode,
} from "@/services/coupon.service";

export async function validateStorefrontCouponAction(code: string, subtotal: number) {
  try {
    const result = await validateCouponCode(code, subtotal);
    return { success: true, data: result };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Invalid coupon code.",
    };
  }
}

export async function getAdminCouponsAction() {
  try {
    await requireAdmin();
    const coupons = await listCoupons();
    return { success: true, data: coupons };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to load coupons.",
    };
  }
}

export async function createAdminCouponAction(input: {
  code: string;
  description?: string;
  discountType: CouponDiscountType;
  discountValue: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number | null;
  usageLimit?: number | null;
  expiresAt?: string | null;
}) {
  try {
    await requireAdmin();
    const created = await createCoupon({
      ...input,
      expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
    });
    revalidatePath("/settings");
    return { success: true, data: created };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create coupon.",
    };
  }
}

export async function toggleAdminCouponAction(id: string, isActive: boolean) {
  try {
    await requireAdmin();
    await toggleCouponStatus(id, isActive);
    revalidatePath("/settings");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update coupon.",
    };
  }
}
