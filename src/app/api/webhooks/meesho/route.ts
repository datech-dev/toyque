import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  normalizeMeeshoSubOrder,
  resolveMeeshoCredentials,
} from "@/services/meesho.service";
import {
  ingestMarketplaceOrders,
  verifyMarketplaceWebhookSignature,
} from "@/services/marketplace.service";

/**
 * Meesho Supplier API Order & Status Push Webhook
 * - Verifies HMAC-SHA256 `x-meesho-signature` when meesho_webhook_secret is configured
 * - Deduplicates events via WebhookEvent(provider="MEESHO", eventId)
 * - Idempotently ingests incoming Meesho sub-orders into Ruha Aura Orders
 */
export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const creds = await resolveMeeshoCredentials();
    const signature = request.headers.get("x-meesho-signature");

    if (
      creds.webhookSecret &&
      !verifyMarketplaceWebhookSignature(rawBody, signature, creds.webhookSecret)
    ) {
      return NextResponse.json(
        { error: "Invalid Meesho webhook signature" },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody || "{}");
    const eventId =
      payload?.event_id ||
      payload?.sub_order_num ||
      `msh_evt_${Date.now()}`;

    try {
      await prisma.webhookEvent.create({
        data: {
          provider: "MEESHO",
          eventId: String(eventId),
          payload,
          status: "COMPLETED",
        },
      });
    } catch {
      return NextResponse.json(
        { status: "ok", duplicate: true },
        { status: 200 }
      );
    }

    const rawOrder = payload?.order || payload?.data || payload;
    const normalized = normalizeMeeshoSubOrder(rawOrder);

    if (normalized) {
      const summary = await ingestMarketplaceOrders("MEESHO", [normalized]);
      return NextResponse.json({ status: "ok", summary }, { status: 200 });
    }

    return NextResponse.json({ status: "ok", ignored: true }, { status: 200 });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        status: "error",
        message: err instanceof Error ? err.message : "Invalid payload",
      },
      { status: 400 }
    );
  }
}

