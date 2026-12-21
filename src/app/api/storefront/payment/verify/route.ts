import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  processPaymentWebhook,
  verifyRazorpayPaymentSignature,
} from "@/services/payment.service";
import { hydrateMagicOrderFromRazorpay } from "@/services/magic-checkout.service";

const verifySchema = z.object({
  orderNumber: z.string().trim().min(1),
  razorpay_order_id: z.string().trim().min(1),
  razorpay_payment_id: z.string().trim().min(1),
  razorpay_signature: z.string().trim().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.json();
    const parsed = verifySchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid Razorpay payment verification payload." },
        { status: 400 }
      );
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    if (!keySecret) {
      return NextResponse.json(
        { error: "Razorpay secret key is not configured on the server." },
        { status: 500 }
      );
    }

    const { orderNumber, razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      parsed.data;

    const isSignatureValid = verifyRazorpayPaymentSignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      keySecret
    );

    if (!isSignatureValid) {
      return NextResponse.json(
        { error: "Payment signature verification failed." },
        { status: 401 }
      );
    }

    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: {
        payments: {
          where: { provider: "RAZORPAY" },
          include: { attempts: true },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const matchingAttempt = order.payments.some((p) =>
      p.attempts.some((a) => a.gatewayOrderId === razorpay_order_id)
    );

    if (!matchingAttempt) {
      return NextResponse.json(
        { error: "Razorpay order ID does not match this order." },
        { status: 400 }
      );
    }

    // Sync customer contact, shipping address, shipping fee, and coupon applied inside Magic Checkout
    const hydrated = await hydrateMagicOrderFromRazorpay(
      order.id,
      razorpay_order_id
    );

    const paidAmount =
      hydrated.paidAmountRupees !== null && hydrated.paidAmountRupees > 0
        ? hydrated.paidAmountRupees
        : Number(order.amountDue);

    const result = await processPaymentWebhook({
      provider: "RAZORPAY",
      eventId: `checkout_verify_${razorpay_payment_id}`,
      orderNumber: order.orderNumber,
      gatewayTransactionId: razorpay_payment_id,
      paidAmount,
      paidCurrency: "INR",
      rawPayload: {
        source: "checkout_verify",
        razorpay_order_id,
        razorpay_payment_id,
      },
    });

    return NextResponse.json({
      verified: true,
      orderNumber: order.orderNumber,
      status: result.status,
    });
  } catch (error: unknown) {
    console.error("[RAZORPAY VERIFY ERROR]", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Payment verification failed.",
      },
      { status: 400 }
    );
  }
}
