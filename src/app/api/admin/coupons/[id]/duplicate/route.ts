import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/errors";
import { duplicateAdminCoupon } from "@/services/coupon-management.service";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const copy = await duplicateAdminCoupon(id, admin.id);
    return NextResponse.json(successResponse(copy), { status: 201 });
  } catch (error) {
    const { body, status } = errorResponse(error);
    return NextResponse.json(body, { status });
  }
}
