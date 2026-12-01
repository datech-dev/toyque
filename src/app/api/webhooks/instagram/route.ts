import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { instagramAdapter } from "@/lib/messaging/instagram";
import { processIncomingWebhookMessage } from "@/services/conversation.service";
import crypto from "crypto";

/**
 * Instagram Direct Graph API Webhook Endpoint for Ruha Aura
 * GET: Webhook verification with Meta
 * POST: Receive real-time customer DMs and story mentions
 */

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  let verifyToken = process.env.INSTAGRAM_WEBHOOK_VERIFY_TOKEN;
  if (!verifyToken) {
    const dbSetting = await prisma.businessSetting.findUnique({
      where: { key: "instagram_verify_token" },
    });
    verifyToken = dbSetting?.value || "ruha_aura_webhook_verify_token";
  }

  if (mode === "subscribe" && token === verifyToken) {
    console.log("[INSTAGRAM WEBHOOK] Verified successfully");
    return new Response(challenge, { status: 200 });
  }

  console.warn("[INSTAGRAM WEBHOOK] Verification failed. Invalid verify token.");
  return NextResponse.json({ error: "Verification failed" }, { status: 403 });
}

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-hub-signature-256");

    // Webhook Signature Verification if META_APP_SECRET is configured (env or DB settings)
    let appSecret = process.env.META_APP_SECRET;
    if (!appSecret) {
      const secretRow = await prisma.businessSetting.findUnique({ where: { key: "meta_app_secret" } });
      appSecret = secretRow?.value;
    }

    if (appSecret) {
      if (!signature) {
        return NextResponse.json({ error: "Missing webhook signature" }, { status: 401 });
      }
      const parts = signature.split("=");
      if (parts.length !== 2 || parts[0] !== "sha256") {
        return NextResponse.json({ error: "Invalid signature format" }, { status: 401 });
      }
      const expected = crypto
        .createHmac("sha256", appSecret)
        .update(rawBody)
        .digest("hex");
      const providedBuf = Buffer.from(parts[1], "hex");
      const expectedBuf = Buffer.from(expected, "hex");
      if (
        providedBuf.length !== expectedBuf.length ||
        providedBuf.length === 0 ||
        !crypto.timingSafeEqual(providedBuf, expectedBuf)
      ) {
        console.warn("[INSTAGRAM WEBHOOK] Invalid HMAC signature.");
        return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
      }
    }

    const payload = JSON.parse(rawBody);

    // Event Deduplication via WebhookEvent
    const entryId = payload?.entry?.[0]?.id || `ig_${Date.now()}`;
    const firstMsgId = payload?.entry?.[0]?.messaging?.[0]?.message?.mid;
    const eventId = firstMsgId || `${entryId}_${Date.now()}`;

    try {
      await prisma.webhookEvent.create({
        data: {
          provider: "INSTAGRAM",
          eventId,
          payload: payload as any,
          status: "COMPLETED",
        },
      });
    } catch {
      // Duplicate event
      return NextResponse.json({ status: "ok", duplicate: true }, { status: 200 });
    }

    // Parse and record incoming messages in Unified Inbox
    const incomingMessages = instagramAdapter.parseIncomingWebhook(payload);
    for (const msgPayload of incomingMessages) {
      await processIncomingWebhookMessage(msgPayload);
    }

    return NextResponse.json({ status: "ok" }, { status: 200 });
  } catch (error) {
    console.error("[INSTAGRAM WEBHOOK ERROR]", error);
    return NextResponse.json(
      { status: "error", message: (error as Error).message },
      { status: 200 }
    );
  }
}

