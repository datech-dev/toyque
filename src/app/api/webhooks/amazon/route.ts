import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  resolveAmazonCredentials,
  syncAmazonOrders,
} from "@/services/amazon.service";
import { verifyMarketplaceWebhookSignature } from "@/services/marketplace.service";

/**
 * Amazon SP-API / EventBridge Order Notification Webhook
 * - Verifies HMAC-SHA256 signature (`x-amazon-signature`) when amazon_webhook_secret is configured
 * - Deduplicates events via WebhookEvent(provider="AMAZON", eventId)
 * - Triggers incremental order pull on ORDER_CHANGE notifications
 */
export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const creds = await resolveAmazonCredentials();
    const signature = request.headers.get("x-amazon-signature");

    if (
      creds.webhookSecret &&
      !verifyMarketplaceWebhookSignature(rawBody, signature, creds.webhookSecret)
    ) {
      return NextResponse.json(
        { error: "Invalid Amazon webhook signature" },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody || "{}");
    const eventId =
      payload?.NotificationMetadata?.NotificationId ||
      payload?.EventId ||
      `amz_evt_${Date.now()}`;

    try {
      await prisma.webhookEvent.create({
        data: {
          provider: "AMAZON",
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

    if (
      payload?.NotificationType === "ORDER_CHANGE" ||
      payload?.notificationType === "ORDER_CHANGE"
    ) {
      await syncAmazonOrders({ createdAfterDays: 2 });
    }

    return NextResponse.json({ status: "ok", eventId }, { status: 200 });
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

