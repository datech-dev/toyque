import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { AuthenticationError } from "@/lib/errors";
import { createStorefrontOrder } from "@/services/storefront.service";
import { storefrontOrderSchema } from "@/lib/validations/storefront";
import {
  checkPersistentRateLimit,
  getClientIp,
  RateLimits,
} from "@/lib/rate-limiter";

export async function POST(request: NextRequest) {
  try {
    // Enforce mandatory customer authentication before order placement
    const user = await requireAuth();

    const ip = getClientIp(request.headers);
    const rate = await checkPersistentRateLimit(
      `checkout:${user.id}:${ip}`,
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

    const orderResult = await createStorefrontOrder(parsed.data, {
      authenticatedUserId: user.id,
    });

    return NextResponse.json(orderResult);
  } catch (error: unknown) {
    if (error instanceof AuthenticationError) {
      return NextResponse.json(
        {
          error: "Please sign in or create an account to place your order.",
          code: "AUTHENTICATION_REQUIRED",
        },
        { status: 401 }
      );
    }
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
