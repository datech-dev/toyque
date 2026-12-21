import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  processPaymentWebhook,
  verifyWebhookSignature,
} from "@/services/payment.service";
import { hydrateMagicOrderFromRazorpay } from "@/services/magic-checkout.service";

/**
 * Payment Gateway Webhook Endpoint (Razorpay / Cashfree / PhonePe)
 * - Verifies cryptographic HMAC-SHA256 signature on raw request body BEFORE JSON parsing.
 * - Rejects invalid/missing signatures with HTTP 401 and zero database mutations.
 * - Validates immutable order.amountDue and currency === "INR" inside processPaymentWebhook().
 */
export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const secret = process.env.PAYMENT_WEBHOOK_SECRET;

    if (!secret) {
      console.error("[PAYMENT WEBHOOK] PAYMENT_WEBHOOK_SECRET is not configured.");
      return NextResponse.json(
        { error: "Payment webhook secret is not configured" },
        { status: 500 }
      );
    }

    const signatureHeader =
      request.headers.get("x-razorpay-signature") ||
      request.headers.get("x-webhook-signature") ||
      request.headers.get("x-payment-signature") ||
      "";

    if (!signatureHeader || !verifyWebhookSignature(rawBody, signatureHeader, secret)) {
      console.warn("[PAYMENT WEBHOOK] Invalid or missing HMAC signature.");
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const payload = JSON.parse(rawBody || "{}");

    // Normalize Razorpay-style or generic payment webhook payload
    const paymentEntity = payload?.payload?.payment?.entity || payload?.data?.payment || payload;
    const provider = String(payload?.provider || "RAZORPAY").toUpperCase();
    const eventId = String(
      payload?.event_id ||
        payload?.id ||
        paymentEntity?.id ||
        `pay_evt_${Date.now()}`
    );
    const orderNumber = String(
      paymentEntity?.notes?.orderNumber ||
        paymentEntity?.order_number ||
        payload?.orderNumber ||
        ""
    ).trim();
    const gatewayTransactionId = String(
      paymentEntity?.id || paymentEntity?.transaction_id || eventId
    );
    // Razorpay sends amount in paise; generic payloads may send rupees
    const rawAmount = Number(paymentEntity?.amount ?? 0);
    const paidAmount =
      payload?.amountUnit === "PAISE" || payload?.payload?.payment?.entity
        ? rawAmount / 100
        : rawAmount;
    const paidCurrency = String(paymentEntity?.currency || "INR").toUpperCase();

    if (!orderNumber) {
      return NextResponse.json(
        { error: "Missing orderNumber in webhook payload" },
        { status: 400 }
      );
    }

    // If Razorpay Magic Checkout webhook includes an order_id, hydrate address/coupon/shipping first
    const razorpayOrderId = String(
      paymentEntity?.order_id || payload?.payload?.order?.entity?.id || ""
    ).trim();
    if (provider === "RAZORPAY" && razorpayOrderId) {
      const orderRecord = await prisma.order.findUnique({
        where: { orderNumber },
        select: { id: true },
      });
      if (orderRecord) {
        await hydrateMagicOrderFromRazorpay(orderRecord.id, razorpayOrderId);
      }
    }

    const result = await processPaymentWebhook({
      provider,
      eventId,
      orderNumber,
      gatewayTransactionId,
      paidAmount,
      paidCurrency,
      rawPayload: payload,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (err: unknown) {
    console.error("[PAYMENT WEBHOOK ERROR]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Webhook processing failed" },
      { status: 400 }
    );
  }
}
