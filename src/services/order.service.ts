import { prisma } from "@/lib/prisma";
import {
  Prisma,
  OrderChannel,
  OrderStatus,
  PaymentStatus,
  PaymentRecordStatus,
  OutboxJobType,
} from "@prisma/client";
import {
  allocateCodStock,
  reserveStock,
  dispatchOrderStock,
} from "./inventory.service";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";

export interface CreateOrderInput {
  channel: OrderChannel;
  channelOrderId?: string | null;
  conversationId?: string | null;
  customerId: string;
  items: {
    variantId: string;
    quantity: number;
    externalLineId?: string;
  }[];
  shippingAddress: {
    recipientName: string;
    phone: string;
    line1: string;
    line2?: string | null;
    city: string;
    state: string;
    pincode: string;
  };
  discountAmount?: number;
  shippingAmount?: number;
  taxAmount?: number;
  couponCode?: string | null;
  giftWrap?: boolean;
  giftWrapFee?: number;
  giftMessage?: string | null;
  isCod?: boolean;
}

/**
 * Generate human-readable order number (e.g. TQ-ORD-00001)
 */
async function generateOrderNumber(): Promise<string> {
  const latestOrder = await prisma.order.findFirst({
    orderBy: { createdAt: "desc" },
    select: { orderNumber: true },
  });
  let nextSeq = 1;
  if (latestOrder?.orderNumber) {
    const match = latestOrder.orderNumber.match(/\d+$/);
    if (match) {
      nextSeq = parseInt(match[0], 10) + 1;
    }
  }
  return `TQ-ORD-${String(nextSeq).padStart(5, "0")}`;
}

/**
 * Create Order with immutable financial and address snapshots
 */
export async function createOrder(input: CreateOrderInput) {
  const {
    channel,
    channelOrderId,
    customerId,
    items,
    shippingAddress,
    discountAmount = 0,
    shippingAmount = 0,
    taxAmount = 0,
    couponCode = null,
    giftWrap = false,
    giftWrapFee = 0,
    giftMessage = null,
    isCod = false,
  } = input;

  if (items.length === 0) {
    throw new ValidationError("Order must contain at least one item");
  }

  return await prisma.$transaction(async (tx) => {
    // 1. Fetch variant prices and details under transaction
    const variantIds = items.map((i) => i.variantId);
    const variants = await tx.productVariant.findMany({
      where: { id: { in: variantIds } },
    });

    if (variants.length !== items.length) {
      throw new NotFoundError("One or more product variants were not found");
    }

    let subtotalAmount = 0;
    const orderItemsData = items.map((item) => {
      const v = variants.find((varItem) => varItem.id === item.variantId)!;
      const unitSelling = Number(v.sellingPrice);
      const unitCost = Number(v.costPrice);
      subtotalAmount += unitSelling * item.quantity;

      return {
        variantId: item.variantId,
        externalLineId: item.externalLineId || null,
        quantity: item.quantity,
        packedQuantity: 0,
        dispatchedQuantity: 0,
        isPacked: false,
        costPriceSnapshot: unitCost,
        sellingPriceSnapshot: unitSelling,
      };
    });

    const appliedGiftWrapFee = giftWrap ? Math.max(0, giftWrapFee) : 0;
    const totalAmount = Math.max(
      0,
      subtotalAmount - discountAmount + shippingAmount + appliedGiftWrapFee
    );
    const amountDue = totalAmount; // Immutable snapshot
    const orderNumber = await generateOrderNumber();
    const reservedUntil = !isCod ? new Date(Date.now() + 15 * 60 * 1000) : null;

    // 2. Create the Order
    const order = await tx.order.create({
      data: {
        orderNumber,
        customerId,
        channel,
        channelOrderId: channelOrderId || null,
        conversationId: input.conversationId || null,
        amountDue,
        totalAmount,
        subtotalAmount,
        discountAmount,
        shippingAmount,
        taxAmount,
        couponCode,
        giftWrap,
        giftMessage,
        reservedUntil,
        cogsDispatched: 0,
        status: isCod ? OrderStatus.CONFIRMED : OrderStatus.PENDING_PAYMENT,
        paymentStatus: isCod ? PaymentStatus.UNPAID_COD : PaymentStatus.PENDING,
        shippingName: shippingAddress.recipientName,
        shippingPhone: shippingAddress.phone,
        shippingAddressLine1: shippingAddress.line1,
        shippingAddressLine2: shippingAddress.line2 || null,
        shippingCity: shippingAddress.city,
        shippingState: shippingAddress.state,
        shippingPincode: shippingAddress.pincode,
        items: {
          create: orderItemsData,
        },
      },
      include: {
        items: true,
      },
    });

    // 3. Stock Transition & Payment Initialization
    const reservationItems = items.map((i) => ({
      variantId: i.variantId,
      quantity: i.quantity,
    }));

    if (isCod) {
      // Direct stock allocation for COD
      await allocateCodStock(order.id, reservationItems, tx);

      // Create COD payment record in PENDING state
      await tx.payment.create({
        data: {
          orderId: order.id,
          paymentNumber: `TQ-PAY-${order.orderNumber.replace(/^(RA|TQ)-ORD-/, "")}`,
          provider: "COD",
          amount: amountDue,
          status: PaymentRecordStatus.PENDING,
        },
      });

      // Enqueue order confirmation outbox job
      await tx.outboxJob.create({
        data: {
          jobType: OutboxJobType.WHATSAPP_CONFIRMATION,
          orderId: order.id,
          payload: { orderNumber: order.orderNumber, phone: shippingAddress.phone },
        },
      });

      // Automatically manifest shipment in Delhivery (processed asynchronously by outbox worker)
      await tx.outboxJob.create({
        data: {
          jobType: OutboxJobType.DELHIVERY_CREATE_SHIPMENT,
          orderId: order.id,
          payload: { orderId: order.id, orderNumber: order.orderNumber },
        },
      });
    } else {
      // 15-minute soft hold for online checkout
      await reserveStock(reservationItems, order.id, tx);

      // Schedule automatic reservation expiry 15 minutes from now
      await tx.outboxJob.create({
        data: {
          jobType: OutboxJobType.RESERVATION_EXPIRY,
          orderId: order.id,
          scheduledFor: reservedUntil!,
          payload: {
            orderId: order.id,
            orderNumber: order.orderNumber,
            items: reservationItems,
          },
        },
      });
    }

    return order;
  });
}

/**
 * Scan-to-Pack item verification
 */
export async function packOrderItem(orderId: string, orderItemId: string, barcodeOrSku: string) {
  return await prisma.$transaction(async (tx) => {
    const item = await tx.orderItem.findUnique({
      where: { id: orderItemId },
      include: { variant: true },
    });

    if (!item || item.orderId !== orderId) {
      throw new NotFoundError("OrderItem", orderItemId);
    }

    // Verify barcode or SKU match
    const isMatch =
      item.variant.barcode === barcodeOrSku || item.variant.sku === barcodeOrSku;

    if (!isMatch) {
      throw new ConflictError(
        `Scanned barcode/SKU '${barcodeOrSku}' does not match expected variant '${item.variant.sku}'`
      );
    }

    if (item.packedQuantity >= item.quantity) {
      throw new ConflictError("Item has already been fully packed");
    }

    const newPackedQty = item.packedQuantity + 1;
    const isNowPacked = newPackedQty === item.quantity;

    await tx.orderItem.update({
      where: { id: orderItemId },
      data: {
        packedQuantity: newPackedQty,
        isPacked: isNowPacked,
      },
    });

    // Check if entire order is now packed
    const allItems = await tx.orderItem.findMany({ where: { orderId } });
    const isEntireOrderPacked = allItems.every((i) =>
      i.id === orderItemId ? isNowPacked : i.isPacked
    );

    if (isEntireOrderPacked) {
      await tx.order.update({
        where: { id: orderId },
        data: { status: OrderStatus.PACKED },
      });
    }

    return { success: true, itemPacked: isNowPacked, orderPacked: isEntireOrderPacked };
  });
}

/**
 * Dispatch Order with recorded fulfillment COGS and Outbox Notification
 */
export async function dispatchOrder(
  orderId: string,
  courierName: string,
  trackingNumber: string,
  trackingUrl?: string
) {
  return await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
        customer: { select: { email: true, fullName: true } },
      },
    });

    if (!order) {
      throw new NotFoundError("Order", orderId);
    }

    if (order.status !== OrderStatus.PACKED) {
      throw new ConflictError(
        `Order ${order.orderNumber} cannot be dispatched from status '${order.status}'. Must be PACKED.`
      );
    }

    // Update line item dispatched quantities and compute total dispatched COGS
    let totalCogs = 0;
    const dispatchItems = [];

    for (const item of order.items) {
      await tx.orderItem.update({
        where: { id: item.id },
        data: { dispatchedQuantity: item.packedQuantity },
      });

      totalCogs += Number(item.costPriceSnapshot) * item.packedQuantity;
      dispatchItems.push({
        variantId: item.variantId,
        quantity: item.packedQuantity,
      });
    }

    // Physical stock exit
    await dispatchOrderStock(order.id, dispatchItems, tx);

    const now = new Date();
    const updatedOrder = await tx.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatus.DISPATCHED,
        dispatchedAt: now,
        cogsDispatched: totalCogs,
        courierName,
        trackingNumber,
      },
    });

    // Durable Outbox notifications (WhatsApp, Email, SMS)
    await tx.outboxJob.create({
      data: {
        jobType: OutboxJobType.WHATSAPP_DISPATCH,
        orderId: order.id,
        payload: {
          orderNumber: order.orderNumber,
          courier: courierName,
          trackingNumber,
          phone: order.shippingPhone,
        },
      },
    });

    if (order.customer?.email) {
      await tx.outboxJob.create({
        data: {
          jobType: OutboxJobType.ORDER_EMAIL_NOTIFICATION,
          orderId: order.id,
          payload: {
            event: "DISPATCH",
            email: order.customer.email,
            customerName: order.customer.fullName || order.shippingName,
            orderNumber: order.orderNumber,
            courier: courierName,
            trackingNumber,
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
            event: "DISPATCH",
            phone: order.shippingPhone,
            orderNumber: order.orderNumber,
            trackingNumber,
          },
        },
      });
    }

    return updatedOrder;
  });
}

export interface OrderQueryInput {
  search?: string;
  status?: OrderStatus;
  channel?: OrderChannel;
  customerId?: string;
  page?: number;
  pageSize?: number;
}

export async function getOrders(query: OrderQueryInput = {}) {
  const { search, status, channel, customerId, page = 1, pageSize = 20 } = query;

  const where: Prisma.OrderWhereInput = {
    ...(status ? { status } : {}),
    ...(channel ? { channel } : {}),
    ...(customerId ? { customerId } : {}),
  };

  if (search && search.trim() !== "") {
    const term = search.trim();
    where.OR = [
      { orderNumber: { contains: term, mode: "insensitive" } },
      { channelOrderId: { contains: term, mode: "insensitive" } },
      { trackingNumber: { contains: term, mode: "insensitive" } },
      { shippingName: { contains: term, mode: "insensitive" } },
      { shippingPhone: { contains: term } },
      { customer: { fullName: { contains: term, mode: "insensitive" } } },
      { customer: { phone: { contains: term } } },
    ];
  }

  const skip = (page - 1) * pageSize;

  const [orders, totalCount] = await Promise.all([
    prisma.order.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { createdAt: "desc" },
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
    }),
    prisma.order.count({ where }),
  ]);

  return {
    orders,
    pagination: {
      page,
      pageSize,
      totalCount,
      totalPages: Math.ceil(totalCount / pageSize),
    },
  };
}

export async function getOrderById(id: string) {
  return await prisma.order.findUnique({
    where: { id },
    include: {
      customer: true,
      items: {
        include: {
          variant: {
            include: {
              product: true,
            },
          },
          returnItems: true,
        },
      },
      payments: {
        include: {
          refunds: true,
        },
      },
      returns: {
        include: {
          items: true,
        },
      },
    },
  });
}
