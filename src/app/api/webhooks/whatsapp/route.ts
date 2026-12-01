import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { whatsAppAdapter } from "@/lib/messaging/whatsapp";
import { processIncomingWebhookMessage } from "@/services/conversation.service";
import crypto from "crypto";

/**
 * WhatsApp Cloud API Webhook Endpoint for Ruha Aura
 * GET: Webhook verification with Meta
 * POST: Receive real-time incoming WhatsApp messages & delivery receipts
 */

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  let verifyToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;
  if (!verifyToken) {
    const dbSetting = await prisma.businessSetting.findUnique({
      where: { key: "whatsapp_verify_token" },
    });
    verifyToken = dbSetting?.value || "ruha_aura_webhook_verify_token";
  }

  if (mode === "subscribe" && token === verifyToken) {
    console.log("[WHATSAPP WEBHOOK] Verified successfully");
    return new Response(challenge, { status: 200 });
  }

  console.warn("[WHATSAPP WEBHOOK] Verification failed. Invalid verify token.");
  return NextResponse.json({ error: "Verification failed" }, { status: 403 });
}

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-hub-signature-256");

    // Webhook Signature Verification if META_APP_SECRET is configured
    const appSecret = process.env.META_APP_SECRET;
    if (appSecret && signature) {
      const parts = signature.split("=");
      if (parts.length === 2 && parts[0] === "sha256") {
        const expected = crypto
          .createHmac("sha256", appSecret)
          .update(rawBody)
          .digest("hex");
        if (
          !crypto.timingSafeEqual(
            Buffer.from(parts[1], "hex"),
            Buffer.from(expected, "hex")
          )
        ) {
          console.warn("[WHATSAPP WEBHOOK] Invalid HMAC signature.");
          return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
        }
      }
    }

    const payload = JSON.parse(rawBody);

    // Event Deduplication via WebhookEvent
    const entryId = payload?.entry?.[0]?.id || `wa_${Date.now()}`;
    const firstMsgId = payload?.entry?.[0]?.changes?.[0]?.value?.messages?.[0]?.id;
    const eventId = firstMsgId || `${entryId}_${Date.now()}`;

    try {
      await prisma.webhookEvent.create({
        data: {
          provider: "WHATSAPP",
          eventId,
          payload: payload as any,
          status: "COMPLETED",
        },
      });
    } catch {
      // Duplicate event
      return NextResponse.json({ status: "ok", duplicate: true }, { status: 200 });
    }

    // 1. Parse and record incoming messages in Unified Inbox
    const incomingMessages = whatsAppAdapter.parseIncomingWebhook(payload);
    for (const msgPayload of incomingMessages) {
      await processIncomingWebhookMessage(msgPayload);
    }

    // 2. Process Delivery & Read Status Receipts
    const changes = payload?.entry?.[0]?.changes?.[0];
    const value = changes?.value;
    if (value) {
      const statuses = value.statuses || [];
      for (const st of statuses) {
        const messageId = st.id;
        const statusStr = st.status?.toUpperCase();

        if (messageId && ["SENT", "DELIVERED", "READ", "FAILED"].includes(statusStr)) {
          // Update Message in Conversation thread
          await prisma.message.updateMany({
            where: { externalId: messageId },
            data: { status: statusStr as any },
          });

          // Also update operational WhatsappMessageLog if present
          await prisma.whatsappMessageLog.updateMany({
            where: { externalMessageId: messageId },
            data: {
              status: statusStr as any,
              ...(statusStr === "FAILED" && st.errors?.[0]
                ? {
                    errorCode: String(st.errors[0].code),
                    errorMessage: st.errors[0].title || st.errors[0].message,
                  }
                : {}),
            },
          });
        }
      }

      // 3. Process STOP keyword to revoke marketing consent
      const messages = value.messages || [];
      for (const msg of messages) {
        const fromPhone = msg.from ? String(msg.from).replace(/\D/g, "") : "";
        const bodyText = msg.text?.body?.trim().toUpperCase() || "";

        if (fromPhone && (bodyText === "STOP" || bodyText === "UNSUBSCRIBE")) {
          const customer = await prisma.customer.findFirst({
            where: {
              OR: [
                { phone: { endsWith: fromPhone.slice(-10) } },
                { whatsappNumber: { endsWith: fromPhone.slice(-10) } },
              ],
            },
          });

          if (customer) {
            await prisma.customer.update({
              where: { id: customer.id },
              data: { marketingOptIn: false },
            });

            await prisma.customerConsentHistory.create({
              data: {
                customerId: customer.id,
                consentType: "MARKETING_WHATSAPP",
                action: "REVOKED",
                source: "WHATSAPP_KEYWORD_STOP",
              },
            });
          }
        }
      }
    }

    return NextResponse.json({ status: "ok" }, { status: 200 });
  } catch (error) {
    console.error("[WHATSAPP WEBHOOK ERROR]", error);
    return NextResponse.json(
      { status: "error", message: (error as Error).message },
      { status: 200 }
    );
  }
}
