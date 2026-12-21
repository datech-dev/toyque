import { prisma } from "@/lib/prisma";
import crypto from "crypto";
import {
  PaymentRecordStatus,
  PaymentStatus,
  OrderStatus,
  RefundStatus,
  OutboxJobType,
} from "@prisma/client";
import { allocateReservedStock } from "./inventory.service";
import { ConflictError, NotFoundError, ValidationError, AuthenticationError } from "@/lib/errors";

export interface RazorpayLineItem {
  sku: string;
  variant_id: string;
  price: number; // in paise
  offer_price: number; // in paise
  quantity: number;
  name: string;
  tax_amount?: number; // in paise
  description?: string;
  image_url?: string;
}

export interface CreatePaymentIntentInput {
  orderId: string;
  provider: "RAZORPAY" | "CASHFREE" | "PHONEPE";
  magicCheckout?: {
    lineItemsTotalInPaise: number;
    lineItems: RazorpayLineItem[];
    shippingFeeInPaise?: number;
  };
}

export interface RazorpayOrderResponse {
  id: string;
  amount: number;
  amount_paid?: number;
  amount_due?: number;
  currency: string;
  receipt?: string;
  status?: string;
  shipping_fee?: number;
  line_items_total?: number;
  promotions?: Array<{
    reference_id?: string;
    code?: string;
    type?: string;
    value?: number;
    value_type?: string;
    description?: string;
  }>;
  customer_details?: {
    name?: string;
    email?: string;
    contact?: string;
    shipping_address?: {
      id?: string;
      name?: string;
      contact?: string;
      line1?: string;
      line2?: string;
      city?: string;
      state?: string;
      country?: string;
      zipcode?: string;
    };
  };
  notes?: Record<string, string>;
}

async function createRazorpayOrder(params: {
  amountInPaise: number;
  receipt: string;
  notes: Record<string, string>;
  magicCheckout?: CreatePaymentIntentInput["magicCheckout"];
}): Promise<RazorpayOrderResponse> {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

  if (!keyId || !keySecret) {
    throw new ValidationError("Razorpay API credentials are not configured on the server.");
  }

  const body: Record<string, unknown> = {
    amount: params.amountInPaise,
    currency: "INR",
    receipt: params.receipt,
    notes: params.notes,
  };

  if (params.magicCheckout) {
    body.line_items_total = params.magicCheckout.lineItemsTotalInPaise;
    body.line_items = params.magicCheckout.lineItems;
    if (typeof params.magicCheckout.shippingFeeInPaise === "number") {
      body.shipping_fee = params.magicCheckout.shippingFeeInPaise;
    }
  }

  const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${authHeader}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    console.error("[RAZORPAY ORDER CREATE FAILED]", response.status, errorText);
    throw new ValidationError("Unable to initialize Razorpay payment order. Please try again.");
  }

  return (await response.json()) as RazorpayOrderResponse;
}

/**
 * Fetch authoritative order details from Razorpay Orders API
 * (used after Magic Checkout to hydrate shipping address, phone, email, and final totals).
 */
export async function fetchRazorpayOrder(
  razorpayOrderId: string
): Promise<RazorpayOrderResponse | null> {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

  if (!keyId || !keySecret || !razorpayOrderId) {
    return null;
  }

  try {
    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const response = await fetch(
      `https://api.razorpay.com/v1/orders/${encodeURIComponent(razorpayOrderId)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Basic ${authHeader}`,
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      console.error("[RAZORPAY ORDER FETCH FAILED]", response.status, errorText);
      return null;
    }

    return (await response.json()) as RazorpayOrderResponse;
  } catch (err) {
    console.error("[RAZORPAY ORDER FETCH ERROR]", err);
    return null;
  }
}

/**
 * Toyque Payment & Two-Step Refund Service
 * Ensures cryptographic webhook verification, amount mismatch fraud detection,
 * and strict two-step refund capacity reservation under database parent row locks.
 */

/**
 * Create Payment Intent validating server-calculated amount_due snapshot
 */
export async function createPaymentIntent(input: CreatePaymentIntentInput) {
  const { orderId, provider } = input;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });

  if (!order) {
    throw new NotFoundError("Order", orderId);
  }

  if (order.paymentStatus === PaymentStatus.PAID) {
    throw new ConflictError("Order has already been paid");
  }

  const amountDue = Number(order.amountDue);
  if (amountDue <= 0) {
    throw new ValidationError("Invalid order amount due");
  }

  const amountInPaise = Math.round(amountDue * 100);
  let gatewayOrderId = `gateway_ord_${order.orderNumber}`;
  let razorpayKeyId: string | undefined;

  if (provider === "RAZORPAY") {
    const rzpOrder = await createRazorpayOrder({
      amountInPaise,
      receipt: order.orderNumber,
      notes: {
        orderId: order.id,
        orderNumber: order.orderNumber,
      },
      magicCheckout: input.magicCheckout,
    });
    gatewayOrderId = rzpOrder.id;
    razorpayKeyId = process.env.RAZORPAY_KEY_ID?.trim();
  }

  return await prisma.$transaction(async (tx) => {
    let payment = await tx.payment.findFirst({
      where: { orderId, provider, status: PaymentRecordStatus.PENDING },
    });

    if (!payment) {
      const paymentNumber = `TQ-PAY-${order.orderNumber.replace(/^(RA|TQ)-ORD-/, "")}`;
      payment = await tx.payment.create({
        data: {
          orderId,
          paymentNumber,
          provider,
          amount: amountDue,
          status: PaymentRecordStatus.PENDING,
        },
      });
    }

    const attemptCount = await tx.paymentAttempt.count({
      where: { paymentId: payment.id },
    });

    const attempt = await tx.paymentAttempt.create({
      data: {
        paymentId: payment.id,
        attemptNumber: attemptCount + 1,
        gatewayOrderId,
        status: "INITIATED",
      },
    });

    return {
      paymentId: payment.id,
      paymentNumber: payment.paymentNumber,
      orderNumber: order.orderNumber,
      amount: amountDue,
      amountInPaise,
      currency: "INR",
      attemptId: attempt.id,
      gatewayOrderId: attempt.gatewayOrderId,
      provider,
      keyId: razorpayKeyId,
    };
  });
}

/**
 * Verify Razorpay Checkout payment signature:
 * HMAC_SHA256(`${razorpayOrderId}|${razorpayPaymentId}`, keySecret)
 */
export function verifyRazorpayPaymentSignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string,
  secret: string
): boolean {
  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature || !secret) {
    return false;
  }
  const payload = `${razorpayOrderId}|${razorpayPaymentId}`;
  return verifyWebhookSignature(payload, razorpaySignature, secret);
}

/**
 * Webhook Cryptographic HMAC SHA-256 Signature Verification
 */
export function verifyWebhookSignature(
  payloadString: string,
  signatureHeader: string,
  secret: string
): boolean {
  try {
    const expectedSignature = crypto
      .createHmac("sha256", secret)
      .update(payloadString)
      .digest("hex");

    const signatureBuffer = Buffer.from(signatureHeader, "utf-8");
    const expectedBuffer = Buffer.from(expectedSignature, "utf-8");

    if (signatureBuffer.length !== expectedBuffer.length) {
      return false;
    }

    return crypto.timingSafeEqual(signatureBuffer, expectedBuffer);
  } catch (err) {
    return false;
  }
}

/**
 * Process Verified Payment Gateway Webhook
 * Checks amount mismatch against immutable amountDue snapshot.
 */
export async function processPaymentWebhook(params: {
  provider: string;
  eventId: string;
  orderNumber: string;
  gatewayTransactionId: string;
  paidAmount: number;
  paidCurrency: string;
  rawPayload: any;
}) {
  const {
    provider,
    eventId,
    orderNumber,
    gatewayTransactionId,
    paidAmount,
    paidCurrency,
    rawPayload,
  } = params;

  // 1. Idempotency store check
  const existingEvent = await prisma.webhookEvent.findUnique({
    where: { provider_eventId: { provider, eventId } },
  });

  if (existingEvent && existingEvent.status === "COMPLETED") {
    return { status: "ALREADY_PROCESSED" };
  }

  const webhookRecord = await prisma.webhookEvent.upsert({
    where: { provider_eventId: { provider, eventId } },
    update: { status: "PROCESSING" },
    create: {
      provider,
      eventId,
      payload: rawPayload,
      status: "PROCESSING",
    },
  });

  try {
    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: {
        items: true,
        customer: { select: { email: true, fullName: true } },
      },
    });

    if (!order) {
      throw new NotFoundError("Order", orderNumber);
    }

    if (order.paymentStatus === PaymentStatus.PAID) {
      await prisma.webhookEvent.update({
        where: { id: webhookRecord.id },
        data: { status: "COMPLETED", processedAt: new Date() },
      });
      return { status: "ALREADY_PAID" };
    }

    const expectedAmount = Number(order.amountDue);

    // 2. Strict Fraud Guard: Amount (in integer paise) and Currency Mismatch
    const paidInPaise = Math.round(paidAmount * 100);
    const expectedInPaise = Math.round(expectedAmount * 100);
    if (paidInPaise !== expectedInPaise || paidCurrency !== "INR") {
      await prisma.webhookEvent.update({
        where: { id: webhookRecord.id },
        data: {
          status: "FAILED",
          errorMessage: `FRAUD_MISMATCH: Paid amount ${paidCurrency} ${paidAmount} does not match expected INR ${expectedAmount}`,
        },
      });

      return {
        status: "REJECTED_AMOUNT_MISMATCH",
        expected: expectedAmount,
        received: paidAmount,
      };
    }

    // 3. Confirm payment and allocate stock in transaction
    await prisma.$transaction(async (tx) => {
      // Find or update payment record
      let payment = await tx.payment.findFirst({
        where: { orderId: order.id, provider },
      });

      if (payment) {
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: PaymentRecordStatus.PAID,
            providerTransactionId: gatewayTransactionId,
          },
        });
      } else {
        payment = await tx.payment.create({
          data: {
            orderId: order.id,
            paymentNumber: `TQ-PAY-${order.orderNumber.replace(/^(RA|TQ)-ORD-/, "")}`,
            provider,
            providerTransactionId: gatewayTransactionId,
            amount: expectedAmount,
            status: PaymentRecordStatus.PAID,
          },
        });
      }

      // Transition Reserved Stock -> Allocated Stock
      const stockItems = order.items.map((i) => ({
        variantId: i.variantId,
        quantity: i.quantity,
      }));
      await allocateReservedStock(order.id, stockItems, tx);

      // Transition order status
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.CONFIRMED,
          paymentStatus: PaymentStatus.PAID,
        },
      });

      // Enqueue Outbox notifications (WhatsApp, Email, SMS)
      await tx.outboxJob.create({
        data: {
          jobType: OutboxJobType.WHATSAPP_CONFIRMATION,
          orderId: order.id,
          payload: { orderNumber: order.orderNumber, phone: order.shippingPhone },
        },
      });

      if (order.customer?.email) {
        await tx.outboxJob.create({
          data: {
            jobType: OutboxJobType.ORDER_EMAIL_NOTIFICATION,
            orderId: order.id,
            payload: {
              event: "CONFIRMATION",
              email: order.customer.email,
              customerName: order.customer.fullName || order.shippingName,
              orderNumber: order.orderNumber,
              totalAmount: Number(order.totalAmount),
            },
          },
        });
      }

      if (order.shippingPhone) {
        await tx.outboxJob.create({
          data: {
            jobType: OutboxJobType.ORDER_SMS_NOTIFICATION,
            orderId: order.id,
            payload: {
              event: "CONFIRMATION",
              phone: order.shippingPhone,
              orderNumber: order.orderNumber,
              totalAmount: Number(order.totalAmount),
            },
          },
        });
      }

      // Mark webhook completed
      await tx.webhookEvent.update({
        where: { id: webhookRecord.id },
        data: { status: "COMPLETED", processedAt: new Date() },
      });
    });

    return { status: "SUCCESS" };
  } catch (err: any) {
    await prisma.webhookEvent.update({
      where: { id: webhookRecord.id },
      data: { status: "FAILED", errorMessage: err.message },
    });
    throw err;
  }
}

/**
 * Two-Step Refund Sequence
 * 1. Reserve refund capacity in DB as PENDING under row lock (Trigger B enforces capacity).
 * 2. Execute gateway call outside the transaction.
 * 3. Update status to COMPLETED or FAILED.
 */
export async function processTwoStepRefund(params: {
  paymentId: string;
  amount: number;
  reason: string;
  actorUserId?: string;
  gatewayCall: () => Promise<{ success: boolean; providerRefundId?: string; error?: string }>;
}) {
  const { paymentId, amount, reason, actorUserId, gatewayCall } = params;

  if (amount <= 0) {
    throw new ValidationError("Refund amount must be positive");
  }

  // STEP 1: Reserve PENDING refund under DB transaction. Trigger B verifies capacity.
  const refundNumber = `TQ-REF-${Date.now().toString().slice(-6)}`;
  const pendingRefund = await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { id: paymentId },
    });

    if (!payment) {
      throw new NotFoundError("Payment", paymentId);
    }

    return await tx.paymentRefund.create({
      data: {
        paymentId,
        refundNumber,
        amount,
        reason,
        status: RefundStatus.PENDING,
        processedById: actorUserId || null,
      },
    });
  });

  // STEP 2: Execute gateway API call OUTSIDE the database transaction
  let gatewayResult;
  try {
    gatewayResult = await gatewayCall();
  } catch (err: any) {
    gatewayResult = { success: false, error: err.message };
  }

  // STEP 3: Settle refund in DB based on gateway outcome
  if (gatewayResult.success) {
    const completedRefund = await prisma.paymentRefund.update({
      where: { id: pendingRefund.id },
      data: {
        status: RefundStatus.COMPLETED,
        providerRefundId: gatewayResult.providerRefundId || `gw_ref_${Date.now()}`,
      },
    });

    // Update parent order and payment status
    const allRefunds = await prisma.paymentRefund.findMany({
      where: { paymentId, status: RefundStatus.COMPLETED },
    });
    const totalRefunded = allRefunds.reduce((sum, r) => sum + Number(r.amount), 0);

    const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
    if (payment) {
      const isFullRefund = totalRefunded >= Number(payment.amount);
      await prisma.payment.update({
        where: { id: paymentId },
        data: {
          status: isFullRefund ? PaymentRecordStatus.REFUNDED : PaymentRecordStatus.PARTIALLY_REFUNDED,
        },
      });

      await prisma.order.update({
        where: { id: payment.orderId },
        data: {
          paymentStatus: isFullRefund ? PaymentStatus.REFUNDED : PaymentStatus.PARTIALLY_REFUNDED,
        },
      });
    }

    return completedRefund;
  } else {
    // Gateway call failed — mark FAILED to free up refundable capacity in Trigger B
    return await prisma.paymentRefund.update({
      where: { id: pendingRefund.id },
      data: {
        status: RefundStatus.FAILED,
      },
    });
  }
}

/**
 * Generate Secure Expiring Order-Scoped Invoice URL
 */
export function generateInvoiceUrl(orderId: string, orderNumber: string, secret: string): string {
  const expiresAt = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
  const payload = `${orderId}:${orderNumber}:${expiresAt}`;
  const token = crypto.createHmac("sha256", secret).update(payload).digest("hex");

  return `/api/invoices/${orderId}?token=${token}&expires=${expiresAt}`;
}

/**
 * Verify Secure Expiring Invoice Token
 */
export function verifyInvoiceToken(
  orderId: string,
  orderNumber: string,
  token: string,
  expiresAtStr: string,
  secret: string
): boolean {
  const expiresAt = parseInt(expiresAtStr, 10);
  if (isNaN(expiresAt) || Date.now() > expiresAt) {
    return false; // Expired
  }

  const payload = `${orderId}:${orderNumber}:${expiresAt}`;
  const expectedToken = crypto.createHmac("sha256", secret).update(payload).digest("hex");

  return crypto.timingSafeEqual(Buffer.from(token, "utf-8"), Buffer.from(expectedToken, "utf-8"));
}

export async function getPaymentsList(query: { search?: string; page?: number; pageSize?: number } = {}) {
  const { search, page = 1, pageSize = 20 } = query;
  const where: any = {};

  if (search && search.trim() !== "") {
    const term = search.trim();
    where.OR = [
      { paymentNumber: { contains: term, mode: "insensitive" } },
      { provider: { contains: term, mode: "insensitive" } },
      { providerTransactionId: { contains: term, mode: "insensitive" } },
      { order: { orderNumber: { contains: term, mode: "insensitive" } } },
      { order: { customer: { fullName: { contains: term, mode: "insensitive" } } } },
    ];
  }

  const skip = (page - 1) * pageSize;

  const [items, totalCount, aggregatePaid] = await Promise.all([
    prisma.payment.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      include: {
        order: {
          include: {
            customer: true,
          },
        },
        refunds: true,
      },
    }),
    prisma.payment.count({ where }),
    prisma.payment.aggregate({
      where: { status: "PAID" },
      _sum: { amount: true },
      _count: { id: true },
    }),
  ]);

  return {
    items,
    pagination: {
      page,
      pageSize,
      totalCount,
      totalPages: Math.ceil(totalCount / pageSize),
    },
    totalPaidAmount: Number(aggregatePaid._sum.amount || 0),
    totalPaidCount: aggregatePaid._count.id,
  };
}

export async function getPaymentDetails(id: string) {
  const payment = await prisma.payment.findUnique({
    where: { id },
    include: {
      order: {
        include: {
          customer: true,
          items: {
            include: {
              variant: {
                include: {
                  product: true,
                },
              },
            },
          },
        },
      },
      refunds: true,
      attempts: true,
    },
  });

  if (!payment) {
    throw new Error("Payment record not found");
  }

  return payment;
}
