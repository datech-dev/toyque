import { NextRequest, NextResponse } from "next/server";
import { resolveMagicShippingInfo } from "@/services/magic-checkout.service";

/**
 * Razorpay Magic Checkout — Shipping Info Callback
 * Public HTTPS endpoint called synchronously by Razorpay while the shopper selects/enters an address.
 * Register URL in Razorpay Dashboard -> Magic Checkout -> Platform Setup -> Shipping Setup:
 *   https://<your-domain>/api/razorpay/magic/shipping-info
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = await resolveMagicShippingInfo(body || {});
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    console.error("[MAGIC SHIPPING INFO ERROR]", err);
    return NextResponse.json(
      {
        addresses: [],
        error: {
          code: "SHIPPING_LOOKUP_FAILED",
          description: "Unable to calculate shipping details right now.",
        },
      },
      { status: 500 }
    );
  }
}
