import { NextRequest, NextResponse } from "next/server";
import { getMagicPromotions } from "@/services/magic-checkout.service";

/**
 * Razorpay Magic Checkout — Get Promotions Callback
 * Public HTTPS endpoint called synchronously by Razorpay to list applicable coupons.
 * Register URL in Razorpay Dashboard -> Magic Checkout -> Platform Setup -> Coupon Settings:
 *   https://<your-domain>/api/razorpay/magic/get-promotions
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const result = await getMagicPromotions(body || {});
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    console.error("[MAGIC GET PROMOTIONS ERROR]", err);
    return NextResponse.json({ promotions: [] }, { status: 200 });
  }
}
