import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import {
  OrderChannel,
  OrderStatus,
  PaymentStatus,
  PaymentRecordStatus,
} from "@prisma/client";
import { allocateCodStock } from "./inventory.service";

export interface NormalizedMarketplaceItem {
  sku: string;
  quantity: number;
  unitPrice?: number;
  externalLineId?: string;
}

export interface NormalizedMarketplaceOrder {
  channel: "AMAZON_INDIA" | "MEESHO";
  channelOrderId: string;
  orderDate?: string;
  isCod?: boolean;
  status?: "CONFIRMED" | "PACKED" | "DISPATCHED" | "CANCELLED";
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  shippingAddress: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pincode: string;
  };
  courierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  shippingLabelUrl?: string;
  shippingAmount?: number;
  discountAmount?: number;
  items: NormalizedMarketplaceItem[];
}

export interface MarketplaceSyncSummary {
  channel: "AMAZON_INDIA" | "MEESHO";
  totalFetched: number;
  createdCount: number;
  skippedDuplicateCount: number;
  unmappedOrders: { channelOrderId: string; missingSkus: string[] }[];
  errors: { channelOrderId: string; message: string }[];
  syncedAt: string;
}

/**
 * Constant-time HMAC-SHA256 verification helper for marketplace webhooks.
 */
export function verifyMarketplaceWebhookSignature(
  rawBody: string,
  signatureHeader: string | null | undefined,
  secret: string
): boolean {
  if (!secret) return true;
  if (!signatureHeader) return false;

  const cleanSig = signatureHeader
    .trim()
    .replace(/^sha256=/i, "");

  const expectedHex = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  const providedBuf = Buffer.from(cleanSig, "hex");
  const expectedBuf = Buffer.from(expectedHex, "hex");

  if (providedBuf.length === 0 || providedBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

/**
 * Resolve or create a CRM Customer record for marketplace buyers.
 * Avoids invalid phone collisions using deterministic channel-prefixed keys when phone is masked.
 */
async function resolveMarketplaceCustomer(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  order: NormalizedMarketplaceOrder
) {
  const digits = (order.customerPhone || "").replace(/\D/g, "");
  const cleanPhone =
    digits.length >= 10
      ? digits.slice(-10)
      : `${order.channel === "AMAZON_INDIA" ? "amz" : "msh"}_${order.channelOrderId}`;

  const existing = await tx.customer.findUnique({
    where: { phone: cleanPhone },
  });

  if (existing) return existing;

  return tx.customer.create({
    data: {
      fullName: order.customerName || "Marketplace Buyer",
      phone: cleanPhone,
      email: order.customerEmail || null,
      totalOrders: 0,
      lifetimeValue: 0,
    },
  });
}

/**
 * Idempotently ingests normalized marketplace orders (Amazon India / Meesho) into the ERP.
 * Enforces UNIQUE(channel, channelOrderId), server-side SKU lookup, and sorted-lock inventory allocation.
 */
export async function ingestMarketplaceOrders(
  channel: "AMAZON_INDIA" | "MEESHO",
  normalizedOrders: NormalizedMarketplaceOrder[]
): Promise<MarketplaceSyncSummary> {
  const summary: MarketplaceSyncSummary = {
    channel,
    totalFetched: normalizedOrders.length,
    createdCount: 0,
    skippedDuplicateCount: 0,
    unmappedOrders: [],
    errors: [],
    syncedAt: new Date().toISOString(),
  };

  if (normalizedOrders.length === 0) {
    return summary;
  }

  // Pre-load all active variants into a case-insensitive SKU map (outside transaction)
  const variants = await prisma.productVariant.findMany({
    where: { isActive: true },
    select: {
      id: true,
      sku: true,
      sellingPrice: true,
      costPrice: true,
    },
  });
  const skuMap = new Map(variants.map((v) => [v.sku.toUpperCase(), v]));

  // Pre-check existing orders in one batch query for deduplication
  const existingOrders = await prisma.order.findMany({
    where: {
      channel: channel as OrderChannel,
      channelOrderId: {
        in: normalizedOrders.map((o) => o.channelOrderId),
      },
    },
    select: { channelOrderId: true },
  });
  const existingIdSet = new Set(existingOrders.map((o) => o.channelOrderId));

  for (const orderInput of normalizedOrders) {
    if (existingIdSet.has(orderInput.channelOrderId)) {
      summary.skippedDuplicateCount++;
      continue;
    }

    // Validate & map SKUs before opening DB transaction
    const missingSkus: string[] = [];
    const mappedItems: {
      variantId: string;
      quantity: number;
      externalLineId?: string;
      sellingPrice: number;
      costPrice: number;
    }[] = [];

    for (const item of orderInput.items) {
      const variant = skuMap.get(item.sku.trim().toUpperCase());
      if (!variant) {
        missingSkus.push(item.sku);
      } else if (item.quantity > 0) {
        mappedItems.push({
          variantId: variant.id,
          quantity: item.quantity,
          externalLineId: item.externalLineId,
          sellingPrice:
            item.unitPrice !== undefined && item.unitPrice >= 0
              ? item.unitPrice
              : Number(variant.sellingPrice),
          costPrice: Number(variant.costPrice),
        });
      }
    }

    if (missingSkus.length > 0 || mappedItems.length === 0) {
      summary.unmappedOrders.push({
        channelOrderId: orderInput.channelOrderId,
        missingSkus: missingSkus.length > 0 ? missingSkus : ["NO_ITEMS"],
      });
      continue;
    }

    try {
      await prisma.$transaction(async (tx) => {
        // Re-check idempotency inside transaction
        const dup = await tx.order.findUnique({
          where: {
            channel_channelOrderId: {
              channel: channel as OrderChannel,
              channelOrderId: orderInput.channelOrderId,
            },
          },
          select: { id: true },
        });
        if (dup) {
          summary.skippedDuplicateCount++;
          return;
        }

        const customer = await resolveMarketplaceCustomer(tx, orderInput);
        const latestOrder = await tx.order.findFirst({
          orderBy: { orderNumber: "desc" },
          select: { orderNumber: true },
        });
        const orderMatch = latestOrder?.orderNumber?.match(/\d+$/);
        const nextOrderSeq = orderMatch ? parseInt(orderMatch[0], 10) + 1 : 1;
        const orderNumber = `RA-ORD-${String(nextOrderSeq).padStart(5, "0")}`;

        const subtotalAmount = mappedItems.reduce(
          (sum, it) => sum + it.sellingPrice * it.quantity,
          0
        );
        const shippingAmount = orderInput.shippingAmount || 0;
        const discountAmount = orderInput.discountAmount || 0;
        const totalAmount = Math.max(
          0,
          subtotalAmount - discountAmount + shippingAmount
        );

        const targetStatus =
          orderInput.status === "DISPATCHED"
            ? OrderStatus.DISPATCHED
            : orderInput.status === "PACKED"
            ? OrderStatus.PACKED
            : orderInput.status === "CANCELLED"
            ? OrderStatus.CANCELLED
            : OrderStatus.CONFIRMED;

        const isCod = Boolean(orderInput.isCod);

        const createdOrder = await tx.order.create({
          data: {
            orderNumber,
            customerId: customer.id,
            channel: channel as OrderChannel,
            channelOrderId: orderInput.channelOrderId,
            subtotalAmount,
            discountAmount,
            shippingAmount,
            totalAmount,
            amountDue: isCod ? totalAmount : 0,
            cogsDispatched: 0,
            status: targetStatus,
            paymentStatus: isCod
              ? PaymentStatus.UNPAID_COD
              : PaymentStatus.PAID,
            shippingName: orderInput.customerName || customer.fullName,
            shippingPhone: customer.phone,
            shippingAddressLine1:
              orderInput.shippingAddress.line1 || "Marketplace Fulfilled",
            shippingAddressLine2: orderInput.shippingAddress.line2 || null,
            shippingCity: orderInput.shippingAddress.city || "India",
            shippingState: orderInput.shippingAddress.state || "India",
            shippingPincode: orderInput.shippingAddress.pincode || "000000",
            courierName: orderInput.courierName || null,
            trackingNumber: orderInput.trackingNumber || null,
            trackingUrl: orderInput.trackingUrl || null,
            shippingLabelUrl: orderInput.shippingLabelUrl || null,
            dispatchedAt:
              targetStatus === OrderStatus.DISPATCHED ? new Date() : null,
            items: {
              create: mappedItems.map((it) => ({
                variantId: it.variantId,
                externalLineId: it.externalLineId || null,
                quantity: it.quantity,
                costPriceSnapshot: it.costPrice,
                sellingPriceSnapshot: it.sellingPrice,
              })),
            },
          },
        });

        // Record prepaid marketplace payment ledger entry
        if (!isCod && totalAmount > 0) {
          const latestPay = await tx.payment.findFirst({
            orderBy: { paymentNumber: "desc" },
            select: { paymentNumber: true },
          });
          const payMatch = latestPay?.paymentNumber?.match(/\d+$/);
          const nextPaySeq = payMatch ? parseInt(payMatch[0], 10) + 1 : 1;
          const paymentNumber = `RA-PAY-${String(nextPaySeq).padStart(5, "0")}`;
          await tx.payment.create({
            data: {
              orderId: createdOrder.id,
              paymentNumber,
              provider: channel === "AMAZON_INDIA" ? "AMAZON_IN" : "MEESHO",
              providerTransactionId: `${channel}_${orderInput.channelOrderId}`,
              amount: totalAmount,
              status: PaymentRecordStatus.PAID,
            },
          });
        }

        // Allocate inventory with deterministic ascending lock order unless cancelled
        if (targetStatus !== OrderStatus.CANCELLED) {
          await allocateCodStock(
            createdOrder.id,
            mappedItems.map((m) => ({
              variantId: m.variantId,
              quantity: m.quantity,
            })),
            tx
          );
        }

        // Increment customer stats
        await tx.customer.update({
          where: { id: customer.id },
          data: {
            totalOrders: { increment: 1 },
            lifetimeValue: { increment: totalAmount },
          },
        });

        existingIdSet.add(orderInput.channelOrderId);
        summary.createdCount++;
      });
    } catch (err: unknown) {
      summary.errors.push({
        channelOrderId: orderInput.channelOrderId,
        message: err instanceof Error ? err.message : "Ingestion failed",
      });
    }
  }

  return summary;
}

/**
 * Push current variant stock count to enabled marketplaces (Amazon SP-API & Meesho).
 * Runs strictly outside any active DB transaction and skips cleanly when not enabled.
 */
export async function syncVariantStockToMarketplaces(variantId: string): Promise<void> {
  const variant = await prisma.productVariant.findUnique({
    where: { id: variantId },
    select: { sku: true, availableQuantity: true },
  });
  if (!variant) return;

  const [{ pushAmazonInventory }, { pushMeeshoInventory }] = await Promise.all([
    import("./amazon.service"),
    import("./meesho.service"),
  ]);

  await Promise.allSettled([
    pushAmazonInventory(variant.sku, variant.availableQuantity),
    pushMeeshoInventory(variant.sku, variant.availableQuantity),
  ]);
}
