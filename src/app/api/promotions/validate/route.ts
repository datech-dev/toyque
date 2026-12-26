import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/errors";
import { promotionEvaluateRequestSchema } from "@/lib/validations/coupon";
import { evaluatePromotions } from "@/services/promotion-engine.service";

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    const rawBody = await request.json();
    const parsed = promotionEvaluateRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || "Invalid validation request." },
        { status: 400 }
      );
    }

    const code = parsed.data.couponCode?.trim().toUpperCase();
    if (!code) {
      return NextResponse.json(
        { success: false, error: "Please enter a coupon code." },
        { status: 400 }
      );
    }

    const result = await evaluatePromotions({
      items: parsed.data.items,
      couponCode: code,
      userId: user?.id ?? null,
      shippingState: parsed.data.shippingState ?? null,
      shippingPincode: parsed.data.shippingPincode ?? null,
    });

    if (!result.valid) {
      return NextResponse.json(
        { success: false, error: result.error || "Coupon is not eligible." },
        { status: 400 }
      );
    }

    return NextResponse.json(successResponse(result));
  } catch (error) {
    const { body, status } = errorResponse(error);
    return NextResponse.json(body, { status });
  }
}
