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
} from "@prisma/client";
import { dispatchOrderStock } from "./inventory.service";
import { ValidationError, NotFoundError } from "@/lib/errors";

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
}

/**
 * Ruha Aura In-Store POS Service (Optional Phase 1B)
 * Implements counter sale with immediate physical stock exit.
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
  } = input;

  if (items.length === 0) {
    throw new ValidationError("POS sale must contain at least one item");
  }

  return await prisma.$transaction(async (tx) => {
    // 1. Fetch variant prices and verify stock
    const variantIds = items.map((i) => i.variantId);
    const variants = await tx.productVariant.findMany({
      where: { id: { in: variantIds } },
    });

    if (variants.length !== items.length) {
      throw new NotFoundError("One or more variants were not found");
    }

    let subtotalAmount = 0;
    let totalCogs = 0;

    const orderItemsData = items.map((item) => {
      const v = variants.find((varItem) => varItem.id === item.variantId)!;
      const unitSelling = Number(v.sellingPrice);
      const unitCost = Number(v.costPrice);

      subtotalAmount += unitSelling * item.quantity;
      totalCogs += unitCost * item.quantity;

      return {
        variantId: item.variantId,
        quantity: item.quantity,
        // CRITICAL POS RETURN SAFEGUARD:
        packedQuantity: item.quantity,
        dispatchedQuantity: item.quantity,
        isPacked: true,
        costPriceSnapshot: unitCost,
        sellingPriceSnapshot: unitSelling,
      };
    });

    const totalAmount = Math.max(0, subtotalAmount - discountAmount);
    const amountDue = totalAmount;

    // 2. Find or create Customer record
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

    // 3. Record verbal consent history if customer opted in at counter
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

    // 4. Generate POS Order Number (e.g. RA-POS-0001)
    const posCount = await tx.order.count({ where: { channel: OrderChannel.POS_STORE } });
    const orderNumber = `RA-POS-${String(posCount + 1).padStart(5, "0")}`;

    const now = new Date();

    // 5. Create POS Order directly as DELIVERED & PAID
    const order = await tx.order.create({
      data: {
        orderNumber,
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
        shippingPincode: "000000",
        dispatchedAt: now,
        deliveredAt: now,
        items: {
          create: orderItemsData,
        },
      },
      include: {
        items: true,
      },
    });

    // 6. Settle Single-Tender Payment immediately as PAID
    await tx.payment.create({
      data: {
        orderId: order.id,
        paymentNumber: `RA-PAY-${orderNumber.replace("RA-POS-", "POS-")}`,
        provider: paymentMethod,
        amount: amountDue,
        status: PaymentRecordStatus.PAID,
      },
    });

    // 7. Immediate physical stock reduction
    const exitItems = items.map((i) => ({
      variantId: i.variantId,
      quantity: i.quantity,
    }));
    await dispatchOrderStock(order.id, exitItems, tx);

    // 8. If verbal WhatsApp opt-in was granted, enqueue digital receipt
    if (verbalWhatsappOptIn && customerPhone !== "0000000000") {
      await tx.outboxJob.create({
        data: {
          jobType: OutboxJobType.WHATSAPP_CONFIRMATION,
          orderId: order.id,
          payload: { orderNumber: order.orderNumber, phone: customerPhone },
        },
      });
    }

    return order;
  });
}
