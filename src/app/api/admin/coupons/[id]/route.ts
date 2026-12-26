import { NextRequest, NextResponse } from "next/server";
import { CouponStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/errors";
import {
  archiveOrDeleteAdminCoupon,
  getAdminCouponById,
  updateAdminCoupon,
  updateCouponStatus,
} from "@/services/coupon-management.service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const coupon = await getAdminCouponById(id);
    return NextResponse.json(successResponse(coupon));
  } catch (error) {
    const { body, status } = errorResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();

    // Fast status transition action (Activate / Pause / Deactivate / Archive)
    if (body && body.statusOnly && Object.values(CouponStatus).includes(body.status)) {
      const updated = await updateCouponStatus(id, body.status as CouponStatus, admin.id);
      return NextResponse.json(successResponse(updated));
    }

    const updated = await updateAdminCoupon(id, body, admin.id);
    return NextResponse.json(successResponse(updated));
  } catch (error) {
    const { body, status } = errorResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const result = await archiveOrDeleteAdminCoupon(id, admin.id);
    return NextResponse.json(successResponse(result));
  } catch (error) {
    const { body, status } = errorResponse(error);
    return NextResponse.json(body, { status });
  }
}
