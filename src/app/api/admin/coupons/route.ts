import { NextRequest, NextResponse } from "next/server";
import { CouponStatus, PromotionType } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/errors";
import {
  createAdminCoupon,
  listAdminCoupons,
} from "@/services/coupon-management.service";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || undefined;
    const statusParam = searchParams.get("status") as CouponStatus | null;
    const promoParam = searchParams.get("promotionType") as PromotionType | null;

    const data = await listAdminCoupons({
      search,
      status: statusParam && Object.values(CouponStatus).includes(statusParam) ? statusParam : undefined,
      promotionType: promoParam && Object.values(PromotionType).includes(promoParam) ? promoParam : undefined,
    });
    return NextResponse.json(successResponse(data));
  } catch (error) {
    const { body, status } = errorResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await request.json();
    const created = await createAdminCoupon(body, admin.id);
    return NextResponse.json(successResponse(created), { status: 201 });
  } catch (error) {
    const { body, status } = errorResponse(error);
    return NextResponse.json(body, { status });
  }
}
