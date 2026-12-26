import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/errors";
import { bulkGenerateCodesSchema } from "@/lib/validations/coupon";
import { generateUniqueCouponCodes } from "@/services/coupon-management.service";

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const body = await request.json();
    const parsed = bulkGenerateCodesSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || "Invalid generation request." },
        { status: 400 }
      );
    }

    const codes = generateUniqueCouponCodes(
      parsed.data.prefix,
      parsed.data.count,
      parsed.data.length
    );
    return NextResponse.json(successResponse({ codes, count: codes.length }));
  } catch (error) {
    const { body, status } = errorResponse(error);
    return NextResponse.json(body, { status });
  }
}
