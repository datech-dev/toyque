import { NextRequest, NextResponse } from "next/server";
import { trackOrderDualKey } from "@/services/storefront.service";
import {
  checkPersistentRateLimit,
  getClientIp,
  RateLimits,
} from "@/lib/rate-limiter";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const ip = getClientIp(request.headers);
    const rate = await checkPersistentRateLimit(
      `track:${ip}`,
      RateLimits.ORDER_TRACKING.limit,
      RateLimits.ORDER_TRACKING.windowSeconds
    );
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many tracking requests. Please wait a minute and try again." },
        { status: 429 }
      );
    }

    const { searchParams } = new URL(request.url);
    const order = searchParams.get("order") || "";
    const contact = searchParams.get("contact") || "";

    if (!order.trim() || !contact.trim()) {
      return NextResponse.json(
        { error: "Order number and phone are required." },
        { status: 400 }
      );
    }

    const orderData = await trackOrderDualKey(order, contact);

    if (!orderData) {
      return NextResponse.json(
        { error: "No matching order found. Please check order number and contact details." },
        { status: 404 }
      );
    }

    return NextResponse.json(orderData);
  } catch (error: any) {
    console.error("Order tracking error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to retrieve order tracking details." },
      { status: 400 }
    );
  }
}

