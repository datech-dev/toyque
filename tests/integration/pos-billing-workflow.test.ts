import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { processPosCounterSale } from "@/services/pos.service";
import { packOrderItem } from "@/services/order.service";
import { lookupBarcodeAction } from "@/actions/barcode.actions";
import { createCategory, createProduct } from "@/services/product.service";
import { OrderChannel, OrderStatus } from "@prisma/client";

describe("POS Barcode Scanning, Billing & Fulfillment Workflow", () => {
  let testCat: any;
  let inStockProduct: any;
  let outOfStockProduct: any;

  beforeAll(async () => {
    testCat = await createCategory(`POS Test Cat ${Date.now()}`);

    // Create an in-stock product with 5 units
    inStockProduct = await createProduct({
      name: `In-Stock Hair Bow ${Date.now()}`,
      categoryId: testCat.id,
      variants: [
        {
          sku: `RA-POS-${Date.now()}-1`,
          variantName: "Standard",
          costPrice: 50,
          sellingPrice: 150,
          mrp: 200,
          availableQuantity: 5,
        },
      ],
    });

    // Create an out-of-stock product with 0 units
    outOfStockProduct = await createProduct({
      name: `Out of Stock Crown ${Date.now()}`,
      categoryId: testCat.id,
      variants: [
        {
          sku: `RA-POS-${Date.now()}-0`,
          variantName: "Gold",
          costPrice: 100,
          sellingPrice: 300,
          mrp: 400,
          availableQuantity: 0,
        },
      ],
    });
  });

  afterAll(async () => {
    if (testCat) {
      const testOrders = await prisma.order.findMany({
        where: {
          items: {
            some: {
              variant: {
                product: { categoryId: testCat.id },
              },
            },
          },
        },
        select: { id: true, customerId: true },
      });
      const orderIds = testOrders.map((o) => o.id);
      const customerIds = testOrders.map((o) => o.customerId);

      await prisma.inventoryTransaction.deleteMany({
        where: {
          variant: {
            product: { categoryId: testCat.id },
          },
        },
      });
      await prisma.payment.deleteMany({
        where: { orderId: { in: orderIds } },
      });
      await prisma.orderItem.deleteMany({
        where: {
          variant: {
            product: { categoryId: testCat.id },
          },
        },
      });
      await prisma.order.deleteMany({
        where: { id: { in: orderIds } },
      });
      if (customerIds.length > 0) {
        const remainingOrders = await prisma.order.findMany({
          where: { customerId: { in: customerIds } },
          select: { customerId: true },
        });
        const customersWithOrders = new Set(remainingOrders.map((o) => o.customerId));
        const safeToDeleteCustomerIds = customerIds.filter((cid) => !customersWithOrders.has(cid));
        if (safeToDeleteCustomerIds.length > 0) {
          await prisma.customer.deleteMany({
            where: { id: { in: safeToDeleteCustomerIds } },
          });
        }
      }
      await prisma.productVariant.deleteMany({
        where: {
          product: { categoryId: testCat.id },
        },
      });
      await prisma.product.deleteMany({
        where: { categoryId: testCat.id },
      });
      await prisma.productCategory.delete({
        where: { id: testCat.id },
      });
    }
  });

  it("finds matching product variant when barcode or SKU is scanned", async () => {
    const variant = inStockProduct.variants[0];
    const found = await lookupBarcodeAction(variant.sku);
    expect(found).not.toBeNull();
    expect(found?.variantId).toBe(variant.id);
    expect(found?.productName).toBe(inStockProduct.name);
    expect(Number(found?.sellingPrice)).toBe(150);
    expect(found?.availableQuantity).toBe(5);
  });

  it("returns null for unknown barcode or SKU", async () => {
    const unknown = await lookupBarcodeAction("UNKNOWN-BARCODE-99999");
    expect(unknown).toBeNull();
  });

  it("processes POS sale with server-side pricing and deducts available stock exactly once", async () => {
    const variant = inStockProduct.variants[0];
    const initialVariant = await prisma.productVariant.findUniqueOrThrow({
      where: { id: variant.id },
    });
    const startingStock = initialVariant.availableQuantity;

    const idempotencyKey = `pos_test_${Date.now()}`;

    const order = await processPosCounterSale({
      items: [{ variantId: variant.id, quantity: 2 }],
      paymentMethod: "POS_CASH",
      customerName: "Sita Sharma",
      customerPhone: "9876543210",
      discountAmount: 20,
      idempotencyKey,
    });

    expect(order).toBeDefined();
    expect(order.orderNumber.startsWith("RA-POS-")).toBe(true);
    expect(Number(order.subtotalAmount)).toBe(300); // 2 * 150
    expect(Number(order.discountAmount)).toBe(20);
    expect(Number(order.totalAmount)).toBe(280); // 300 - 20
    expect(order.payments.length).toBe(1);
    expect(order.payments[0].status).toBe("PAID");

    // Verify stock decreased by exactly 2
    const afterVariant = await prisma.productVariant.findUniqueOrThrow({
      where: { id: variant.id },
    });
    expect(afterVariant.availableQuantity).toBe(startingStock - 2);

    // Idempotent repeat: Calling again with same idempotencyKey returns existing order and does NOT deduct stock
    const repeated = await processPosCounterSale({
      items: [{ variantId: variant.id, quantity: 2 }],
      paymentMethod: "POS_CASH",
      customerName: "Sita Sharma",
      customerPhone: "9876543210",
      discountAmount: 20,
      idempotencyKey,
    });

    expect(repeated.id).toBe(order.id);
    const stockAfterRepeat = await prisma.productVariant.findUniqueOrThrow({
      where: { id: variant.id },
    });
    expect(stockAfterRepeat.availableQuantity).toBe(startingStock - 2); // Unchanged!
  });

  it("prevents completing sale when requested quantity exceeds available stock", async () => {
    const variant = inStockProduct.variants[0];

    // Attempting to buy 99 units when only 3 remain must fail
    await expect(
      processPosCounterSale({
        items: [{ variantId: variant.id, quantity: 99 }],
        paymentMethod: "UPI_QR",
        idempotencyKey: `pos_fail_${Date.now()}`,
      })
    ).rejects.toThrow(/Insufficient stock/);
  });

  it("verifies items in existing order during scan-to-pack without creating new sale or deducting stock", async () => {
    // 1. Create confirmed order
    const variant = inStockProduct.variants[0];
    const customer = await prisma.customer.findFirstOrThrow();

    const existingOrder = await prisma.order.create({
      data: {
        orderNumber: `RA-ORD-TEST-${Date.now()}`,
        customerId: customer.id,
        channel: OrderChannel.WEBSITE_DIRECT,
        status: OrderStatus.CONFIRMED,
        amountDue: 150,
        totalAmount: 150,
        subtotalAmount: 150,
        shippingName: "Priya",
        shippingPhone: "9876500000",
        shippingAddressLine1: "10 Anna Salai",
        shippingCity: "Chennai",
        shippingState: "Tamil Nadu",
        shippingPincode: "600002",
        items: {
          create: [
            {
              variantId: variant.id,
              quantity: 1,
              packedQuantity: 0,
              costPriceSnapshot: 50,
              sellingPriceSnapshot: 150,
            },
          ],
        },
      },
      include: { items: true },
    });

    const stockBeforePack = await prisma.productVariant.findUniqueOrThrow({
      where: { id: variant.id },
    });

    // 2. Scan to pack item against existing order
    const packResult = await packOrderItem(
      existingOrder.id,
      existingOrder.items[0].id,
      variant.sku
    );

    expect(packResult.success).toBe(true);
    expect(packResult.itemPacked).toBe(true);
    expect(packResult.orderPacked).toBe(true);

    // 3. Stock is NOT deducted again during scan-to-pack verification
    const stockAfterPack = await prisma.productVariant.findUniqueOrThrow({
      where: { id: variant.id },
    });
    expect(stockAfterPack.availableQuantity).toBe(stockBeforePack.availableQuantity);

    // Clean up
    await prisma.orderItem.deleteMany({ where: { orderId: existingOrder.id } });
    await prisma.order.delete({ where: { id: existingOrder.id } });
  });
});

