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
        { success: false, error: parsed.error.issues[0]?.message || "Invalid cart payload." },
        { status: 400 }
      );
    }

    const result = await evaluatePromotions({
      items: parsed.data.items,
      couponCode: parsed.data.couponCode ?? parsed.data.couponCodes?.[0] ?? null,
      userId: user?.id ?? null,
      shippingState: parsed.data.shippingState ?? null,
      shippingPincode: parsed.data.shippingPincode ?? null,
    });

    return NextResponse.json(successResponse(result));
  } catch (error) {
    const { body, status } = errorResponse(error);
    return NextResponse.json(body, { status });
  }
}
