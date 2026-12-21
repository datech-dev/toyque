import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createMagicCheckoutOrder } from "@/services/magic-checkout.service";
import { magicCheckoutOrderSchema } from "@/lib/validations/storefront";
import {
  checkPersistentRateLimit,
  getClientIp,
  RateLimits,
} from "@/lib/rate-limiter";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request.headers);
    const rate = await checkPersistentRateLimit(
      `magic-checkout:${ip}`,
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
    const parsed = magicCheckoutOrderSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid checkout bag details.",
        },
        { status: 400 }
      );
    }

    // Attach logged-in customer if available (non-fatal for guests)
    let authenticatedCustomerId: string | null = null;
    try {
      const session = await auth();
      if (session?.user?.id) {
        const customer = await prisma.customer.findUnique({
          where: { userId: session.user.id },
          select: { id: true },
        });
        authenticatedCustomerId = customer?.id ?? null;
      }
    } catch {
      authenticatedCustomerId = null;
    }

    const orderResult = await createMagicCheckoutOrder(
      parsed.data,
      authenticatedCustomerId
    );

    return NextResponse.json(orderResult);
  } catch (error: unknown) {
    console.error("[MAGIC CHECKOUT ORDER ERROR]", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to initialize Magic Checkout. Please try again.",
      },
      { status: 400 }
    );
  }
}
