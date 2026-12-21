import { NextRequest, NextResponse } from "next/server";
import { applyMagicPromotion } from "@/services/magic-checkout.service";

/**
 * Razorpay Magic Checkout — Apply Promotions Callback
 * Public HTTPS endpoint called synchronously by Razorpay when a shopper applies a coupon.
 * Register URL in Razorpay Dashboard -> Magic Checkout -> Platform Setup -> Coupon Settings:
 *   https://<your-domain>/api/razorpay/magic/apply-promotions
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = await applyMagicPromotion(body || {});
    return NextResponse.json(result.body, { status: result.ok ? 200 : 400 });
  } catch (err) {
    console.error("[MAGIC APPLY PROMOTION ERROR]", err);
    return NextResponse.json(
      {
        error: {
          code: "INVALID_PROMOTION",
          description: "Unable to validate coupon code right now.",
        },
      },
      { status: 400 }
    );
  }
}
