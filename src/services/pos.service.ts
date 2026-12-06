import { prisma } from "@/lib/prisma";
import {
  OrderChannel,
  OrderStatus,
  PaymentStatus,
  PaymentRecordStatus,
  ConsentType,
  ConsentAction,
  ConsentSource,
  OutboxJobType,
  InventoryState,
  InventoryDestinationState,
} from "@prisma/client";
import { ValidationError, NotFoundError, ConflictError } from "@/lib/errors";

export interface PosCounterSaleItem {
  variantId: string;
  quantity: number;
}

export interface PosCounterSaleInput {
  items: PosCounterSaleItem[];
  paymentMethod: "POS_CASH" | "UPI_QR" | "CARD";
  customerName?: string;
  customerPhone?: string;
  verbalWhatsappOptIn?: boolean;
  discountAmount?: number;
  cashierUserId?: string;
  idempotencyKey?: string;
}

/**
 * Toyque In-Store POS Service
 * Implements counter sale with deterministic multi-item stock locking and physical stock exit.
 *
 * CRITICAL RULE: Explicitly sets packed_quantity = quantity and
 * dispatched_quantity = quantity upon checkout so that subsequent
 * customer returns are properly allowed under Trigger A!
 */
export async function processPosCounterSale(input: PosCounterSaleInput) {
  const {
    items,
    paymentMethod,
    customerName = "Walk-in Customer",
    customerPhone = "0000000000",
    verbalWhatsappOptIn = false,
    discountAmount = 0,
    cashierUserId,
    idempotencyKey,
  } = input;

  if (items.length === 0) {
    throw new ValidationError("POS sale must contain at least one item");
  }

  return await prisma.$transaction(async (tx) => {
    // 1. Idempotency Check: Prevent duplicate bills or stock deductions from repeated clicks
    if (idempotencyKey) {
      const existing = await tx.order.findUnique({
        where: {
          channel_channelOrderId: {
            channel: OrderChannel.POS_STORE,
            channelOrderId: idempotencyKey,
          },
        },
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
          payments: true,
        },
      });
      if (existing) {
        return existing;
      }
    }

    // 2. Sort items deterministically by variantId to prevent deadlocks
    const sortedItems = [...items].sort((a, b) => a.variantId.localeCompare(b.variantId));
    const variantIds = sortedItems.map((i) => i.variantId);

    const variants = await tx.productVariant.findMany({
      where: { id: { in: variantIds } },
      include: { product: true },
    });

    if (variants.length !== sortedItems.length) {
      throw new NotFoundError("One or more product variants were not found");
    }

    // 3. Acquire FOR UPDATE row locks and verify server-side stock availability
    for (const item of sortedItems) {
      if (item.quantity <= 0) {
        throw new ValidationError("Item quantity must be at least 1");
      }

      const [lockedVariant] = await tx.$queryRaw<
        { id: string; available_quantity: number }[]
      >`
        SELECT id, available_quantity 
        FROM product_variants 
        WHERE id = ${item.variantId} 
        FOR UPDATE
      `;

      if (!lockedVariant) {
        throw new NotFoundError("ProductVariant", item.variantId);
      }

      if (lockedVariant.available_quantity < item.quantity) {
        const vInfo = variants.find((v) => v.id === item.variantId);
        throw new ConflictError(
          `Insufficient stock for "${vInfo?.product.name || item.variantId}". Available: ${lockedVariant.available_quantity}, requested: ${item.quantity}`
        );
      }
    }

    // 4. Calculate server-side prices and totals
    let subtotalAmount = 0;
    let totalCogs = 0;

    const orderItemsData = sortedItems.map((item) => {
      const v = variants.find((varItem) => varItem.id === item.variantId)!;
      const unitSelling = Number(v.sellingPrice);
      const unitCost = Number(v.costPrice);

      subtotalAmount += unitSelling * item.quantity;
      totalCogs += unitCost * item.quantity;

      return {
        variantId: item.variantId,
        quantity: item.quantity,
        packedQuantity: item.quantity,
        dispatchedQuantity: item.quantity,
        isPacked: true,
        costPriceSnapshot: unitCost,
        sellingPriceSnapshot: unitSelling,
      };
    });

    const totalAmount = Math.max(0, subtotalAmount - discountAmount);
    const amountDue = totalAmount;

    // 5. Find or create Customer record
    let customer = await tx.customer.findUnique({
      where: { phone: customerPhone },
    });

    if (!customer) {
      customer = await tx.customer.create({
        data: {
          fullName: customerName,
          phone: customerPhone,
          transactionalOptIn: verbalWhatsappOptIn,
          marketingOptIn: false,
        },
      });
    }

    // 6. Record verbal consent history if customer opted in at counter
    if (verbalWhatsappOptIn && customerPhone !== "0000000000") {
      await tx.customerConsentHistory.create({
        data: {
          customerId: customer.id,
          consentType: ConsentType.TRANSACTIONAL_WHATSAPP,
          action: ConsentAction.GRANTED,
          source: ConsentSource.POS_VERBAL_CONSENT,
        },
      });
    }

    // 7. Generate POS Order Number (e.g. TQ-POS-00001)
    const posCount = await tx.order.count({ where: { channel: OrderChannel.POS_STORE } });
    const orderNumber = `TQ-POS-${String(posCount + 1).padStart(5, "0")}`;

    const now = new Date();

    // 8. Create POS Order directly as DELIVERED & PAID
    const order = await tx.order.create({
      data: {
        orderNumber,
        channelOrderId: idempotencyKey || `POS-${now.getTime()}-${Math.random().toString(36).substring(2, 7)}`,
        customerId: customer.id,
        channel: OrderChannel.POS_STORE,
        amountDue,
        totalAmount,
        subtotalAmount,
        discountAmount,
        shippingAmount: 0,
        cogsDispatched: totalCogs,
        status: OrderStatus.DELIVERED,
        paymentStatus: PaymentStatus.PAID,
        shippingName: customerName,
        shippingPhone: customerPhone,
        shippingAddressLine1: "In-Store Counter Purchase",
        shippingCity: "Store Counter",
        shippingState: "Retail Floor",
        shippingPincode: "600002",
        dispatchedAt: now,
        deliveredAt: now,
        items: {
          create: orderItemsData,
        },
      },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: true,
              },
            },
          },
        },
        customer: true,
      },
    });

    // 9. Settle Single-Tender Payment immediately as PAID
    const payment = await tx.payment.create({
      data: {
        orderId: order.id,
        paymentNumber: `TQ-PAY-${orderNumber.replace(/^(RA|TQ)-POS-/, "POS-")}`,
        provider: paymentMethod,
        amount: amountDue,
        status: PaymentRecordStatus.PAID,
      },
    });

    // 10. Immediate physical stock reduction: Available -> Dispatched Exit
    for (const item of sortedItems) {
      await tx.productVariant.update({
        where: { id: item.variantId },
        data: {
          availableQuantity: { decrement: item.quantity },
        },
      });

      await tx.inventoryTransaction.create({
        data: {
          operationReference: order.orderNumber,
          variantId: item.variantId,
          sourceState: InventoryState.AVAILABLE,
          destinationState: InventoryDestinationState.DISPATCHED_EXIT,
          quantity: item.quantity,
          reason: `POS Counter sale ${order.orderNumber}: instant physical stock exit`,
        },
      });
    }

    // 11. If verbal WhatsApp opt-in was granted, enqueue digital receipt
    if (verbalWhatsappOptIn && customerPhone !== "0000000000") {
      await tx.outboxJob.create({
        data: {
          jobType: OutboxJobType.WHATSAPP_CONFIRMATION,
          orderId: order.id,
          payload: { orderNumber: order.orderNumber, phone: customerPhone },
        },
      });
    }

    return {
      ...order,
      payments: [payment],
    };
  });
}

