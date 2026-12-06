import { NextRequest, NextResponse } from "next/server";
import { createStorefrontOrder } from "@/services/storefront.service";
import { storefrontOrderSchema } from "@/lib/validations/storefront";
import {
  checkPersistentRateLimit,
  getClientIp,
  RateLimits,
} from "@/lib/rate-limiter";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request.headers);
    const rate = await checkPersistentRateLimit(
      `checkout:${ip}`,
      RateLimits.CHECKOUT_INTENT.limit,
      RateLimits.CHECKOUT_INTENT.windowSeconds
    );
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many checkout attempts. Please wait a minute and try again." },
        { status: 429 }
      );
    }

    const rawBody = await request.json();
    const parsed = storefrontOrderSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid checkout details.",
        },
        { status: 400 }
      );
    }

    const orderResult = await createStorefrontOrder(parsed.data);

    return NextResponse.json(orderResult);
  } catch (error: unknown) {
    console.error("Storefront order creation error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to process order. Please try again.",
      },
      { status: 400 }
    );
  }
}
