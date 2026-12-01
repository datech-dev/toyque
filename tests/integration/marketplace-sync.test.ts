import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { OrderChannel } from "@prisma/client";
import { ingestMarketplaceOrders } from "@/services/marketplace.service";

describe("Amazon & Meesho Idempotent Order Ingestion", () => {
  const createdChannelOrderIds: string[] = [];
  let testVariantId = "";
  let testSku = "";
  let initialAvailable = 0;

  beforeAll(async () => {
    const variant = await prisma.productVariant.findFirst({
      where: { isActive: true, availableQuantity: { gte: 5 } },
      select: { id: true, sku: true, availableQuantity: true },
    });
    if (!variant) {
      throw new Error("Need an active variant with >= 5 stock to run test.");
    }
    testVariantId = variant.id;
    testSku = variant.sku;
    initialAvailable = variant.availableQuantity;
  });

  afterAll(async () => {
    if (createdChannelOrderIds.length > 0) {
      const orders = await prisma.order.findMany({
        where: { channelOrderId: { in: createdChannelOrderIds } },
        select: { id: true, customerId: true },
      });
      const orderIds = orders.map((o) => o.id);
      const customerIds = orders.map((o) => o.customerId);

      await prisma.inventoryTransaction.deleteMany({
        where: { operationReference: { in: orderIds } },
      });
      await prisma.payment.deleteMany({
        where: { orderId: { in: orderIds } },
      });
      await prisma.orderItem.deleteMany({
        where: { orderId: { in: orderIds } },
      });
      await prisma.order.deleteMany({
        where: { id: { in: orderIds } },
      });
      await prisma.customer.deleteMany({
        where: { id: { in: customerIds }, phone: { startsWith: "amz_" } },
      });
      await prisma.customer.deleteMany({
        where: { id: { in: customerIds }, phone: { startsWith: "msh_" } },
      });

      await prisma.productVariant.update({
        where: { id: testVariantId },
        data: {
          availableQuantity: initialAvailable,
          allocatedQuantity: 0,
        },
      });
    }
  });

  it("ingests Amazon order once, allocates stock, and skips duplicate syncs", async () => {
    const amzId = `402-TEST-${Date.now()}`;
    createdChannelOrderIds.push(amzId);

    const payload = [
      {
        channel: "AMAZON_INDIA" as const,
        channelOrderId: amzId,
        isCod: false,
        customerName: "Ananya R",
        shippingAddress: {
          line1: "45 MG Road",
          city: "Bengaluru",
          state: "Karnataka",
          pincode: "560001",
        },
        items: [
          {
            sku: testSku,
            quantity: 2,
            externalLineId: `${amzId}-LINE-1`,
          },
        ],
      },
    ];

    const first = await ingestMarketplaceOrders("AMAZON_INDIA", payload);
    expect(first.createdCount).toBe(1);
    expect(first.skippedDuplicateCount).toBe(0);

    const afterFirst = await prisma.productVariant.findUnique({
      where: { id: testVariantId },
      select: { availableQuantity: true },
    });
    expect(afterFirst?.availableQuantity).toBe(initialAvailable - 2);

    // Re-running identical sync must deduplicate cleanly without deducting stock again
    const second = await ingestMarketplaceOrders("AMAZON_INDIA", payload);
    expect(second.createdCount).toBe(0);
    expect(second.skippedDuplicateCount).toBe(1);

    const orderRecord = await prisma.order.findUnique({
      where: {
        channel_channelOrderId: {
          channel: OrderChannel.AMAZON_INDIA,
          channelOrderId: amzId,
        },
      },
    });
    expect(orderRecord).not.toBeNull();
  });

  it("ingests Meesho sub-order with AWB tracking and reports unmapped SKUs cleanly", async () => {
    const mshId = `MSH-TEST-${Date.now()}`;
    createdChannelOrderIds.push(mshId);

    const result = await ingestMarketplaceOrders("MEESHO", [
      {
        channel: "MEESHO",
        channelOrderId: mshId,
        isCod: true,
        courierName: "Delhivery",
        trackingNumber: "AWB_MSH_999",
        customerName: "Kavya M",
        shippingAddress: {
          line1: "18 T Nagar",
          city: "Chennai",
          state: "Tamil Nadu",
          pincode: "600017",
        },
        items: [{ sku: testSku, quantity: 1 }],
      },
      {
        channel: "MEESHO",
        channelOrderId: `MSH-UNKNOWN-${Date.now()}`,
        isCod: false,
        customerName: "Unknown SKU Buyer",
        shippingAddress: {
          line1: "1 Street",
          city: "Chennai",
          state: "TN",
          pincode: "600001",
        },
        items: [{ sku: "NON-EXISTENT-SKU-999", quantity: 1 }],
      },
    ]);

    expect(result.createdCount).toBe(1);
    expect(result.unmappedOrders.length).toBe(1);
    expect(result.unmappedOrders[0].missingSkus).toContain("NON-EXISTENT-SKU-999");

    const mshOrder = await prisma.order.findUnique({
      where: {
        channel_channelOrderId: {
          channel: OrderChannel.MEESHO,
          channelOrderId: mshId,
        },
      },
    });
    expect(mshOrder?.courierName).toBe("Delhivery");
    expect(mshOrder?.trackingNumber).toBe("AWB_MSH_999");
  });
});

