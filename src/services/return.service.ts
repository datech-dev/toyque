import { prisma } from "@/lib/prisma";
import {
  InventoryDestinationState,
  InventoryState,
  OrderStatus,
  ReturnInspectionStatus,
  ReturnReason,
  ReturnStatus,
} from "@prisma/client";
import { recordReturnDisposition } from "./inventory.service";
import { getNextSequenceNumber } from "./numbering.service";
import { logAudit } from "./audit.service";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";

export interface CreateReturnInput {
  orderId: string;
  reason: ReturnReason;
  notes?: string;
  items: Array<{
    orderItemId: string;
    receivedQuantity: number;
  }>;
  actorId: string;
}

export interface InspectReturnItemInput {
  returnItemId: string;
  sellableQuantity: number;
  damagedQuantity: number;
  actorId: string;
}

/**
 * Fetch returns queue, summary metrics, and dispatched/delivered orders eligible for return logging.
 */
export async function getReturnsOverview() {
  const [returns, returnableOrders, agg] = await Promise.all([
    prisma.return.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            totalAmount: true,
            customer: { select: { id: true, fullName: true, phone: true } },
          },
        },
        items: {
          orderBy: { createdAt: "asc" },
          include: {
            variant: {
              select: {
                id: true,
                sku: true,
                variantName: true,
                availableQuantity: true,
                returnPendingQuantity: true,
                damagedQuarantineQuantity: true,
                product: { select: { id: true, name: true } },
              },
            },
            inspectedBy: { select: { id: true, name: true } },
          },
        },
      },
    }),
    prisma.order.findMany({
      where: {
        status: {
          in: [OrderStatus.DISPATCHED, OrderStatus.DELIVERED, OrderStatus.RETURN_PENDING],
        },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: {
        id: true,
        orderNumber: true,
        status: true,
        createdAt: true,
        customer: { select: { fullName: true, phone: true } },
        items: {
          select: {
            id: true,
            variantId: true,
            quantity: true,
            variant: {
              select: {
                sku: true,
                variantName: true,
                product: { select: { name: true } },
              },
            },
          },
        },
      },
    }),
    prisma.returnItem.aggregate({
      _sum: {
        receivedQuantity: true,
        sellableQuantity: true,
        damagedQuantity: true,
      },
    }),
  ]);

  const pendingCount = returns.filter(
    (r) => r.status === ReturnStatus.REQUESTED || r.status === ReturnStatus.RECEIVED
  ).length;

  return {
    returns: returns.map((r) => ({
      ...r,
      order: {
        ...r.order,
        totalAmount: Number(r.order.totalAmount),
      },
    })),
    returnableOrders,
    stats: {
      totalReturns: returns.length,
      pendingInspectionCount: pendingCount,
      restockedUnits: agg._sum.sellableQuantity || 0,
      damagedUnits: agg._sum.damagedQuantity || 0,
      totalReceivedUnits: agg._sum.receivedQuantity || 0,
    },
  };
}

/**
 * Log a received return / RTO parcel and move received units into RETURN_PENDING state.
 */
export async function createReturnRecord(input: CreateReturnInput) {
  const validItems = input.items.filter((i) => i.receivedQuantity > 0);
  if (validItems.length === 0) {
    throw new ValidationError("Enter at least one returned item quantity greater than 0.");
  }

  const returnNumber = await getNextSequenceNumber("RETURN");

  const created = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: input.orderId },
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundError("Order", input.orderId);
    }

    if (
      order.status !== OrderStatus.DISPATCHED &&
      order.status !== OrderStatus.DELIVERED &&
      order.status !== OrderStatus.RETURN_PENDING
    ) {
      throw new ConflictError(
        `Returns can only be logged for dispatched or delivered orders (current status: ${order.status}).`
      );
    }

    const existingReturns = await tx.returnItem.findMany({
      where: { orderItemId: { in: validItems.map((i) => i.orderItemId) } },
      select: { orderItemId: true, receivedQuantity: true },
    });

    const returnItemsData: Array<{
      orderItemId: string;
      variantId: string;
      receivedQuantity: number;
    }> = [];

    for (const reqItem of validItems) {
      const orderItem = order.items.find((oi) => oi.id === reqItem.orderItemId);
      if (!orderItem) {
        throw new NotFoundError("OrderItem", reqItem.orderItemId);
      }

      const alreadyReturned = existingReturns
        .filter((er) => er.orderItemId === orderItem.id)
        .reduce((sum, er) => sum + er.receivedQuantity, 0);

      if (alreadyReturned + reqItem.receivedQuantity > orderItem.quantity) {
        throw new ConflictError(
          `Return quantity exceeds purchased quantity (${orderItem.quantity}) for order item.`
        );
      }

      returnItemsData.push({
        orderItemId: orderItem.id,
        variantId: orderItem.variantId,
        receivedQuantity: reqItem.receivedQuantity,
      });

      await tx.$queryRaw`
        SELECT id FROM product_variants WHERE id = ${orderItem.variantId} FOR UPDATE
      `;

      await tx.productVariant.update({
        where: { id: orderItem.variantId },
        data: { returnPendingQuantity: { increment: reqItem.receivedQuantity } },
      });

      await tx.inventoryTransaction.create({
        data: {
          operationReference: returnNumber,
          variantId: orderItem.variantId,
          sourceState: InventoryState.NONE,
          destinationState: InventoryDestinationState.RETURN_PENDING,
          quantity: reqItem.receivedQuantity,
          reason: `Return received (${input.reason}): awaiting QC inspection`,
          performedById: input.actorId,
        },
      });
    }

    const returnRecord = await tx.return.create({
      data: {
        returnNumber,
        orderId: order.id,
        reason: input.reason,
        status: ReturnStatus.RECEIVED,
        notes: input.notes?.trim() || null,
        items: {
          create: returnItemsData.map((ri) => ({
            orderItemId: ri.orderItemId,
            variantId: ri.variantId,
            receivedQuantity: ri.receivedQuantity,
            inspectionStatus: ReturnInspectionStatus.PENDING,
          })),
        },
      },
    });

    await tx.order.update({
      where: { id: order.id },
      data: { status: OrderStatus.RETURN_PENDING },
    });

    return returnRecord;
  });

  await logAudit({
    userId: input.actorId,
    action: "create",
    entityType: "return",
    entityId: created.id,
    newValue: {
      returnNumber: created.returnNumber,
      orderId: input.orderId,
      reason: input.reason,
    },
  });

  return created;
}

/**
 * Inspect a received return item and route quantities into Available (restock) or Damaged Quarantine.
 */
export async function inspectAndRestockReturnItem(input: InspectReturnItemInput) {
  const { returnItemId, sellableQuantity, damagedQuantity, actorId } = input;

  if (sellableQuantity < 0 || damagedQuantity < 0) {
    throw new ValidationError("Quantities cannot be negative.");
  }

  const updated = await prisma.$transaction(async (tx) => {
    const returnItem = await tx.returnItem.findUnique({
      where: { id: returnItemId },
      include: {
        return: {
          include: {
            items: true,
            order: { select: { id: true } },
          },
        },
      },
    });

    if (!returnItem) {
      throw new NotFoundError("ReturnItem", returnItemId);
    }

    if (returnItem.inspectionStatus !== ReturnInspectionStatus.PENDING) {
      throw new ConflictError("This return item has already been inspected.");
    }

    if (sellableQuantity + damagedQuantity !== returnItem.receivedQuantity) {
      throw new ValidationError(
        `Sellable (${sellableQuantity}) + Damaged (${damagedQuantity}) must equal received quantity (${returnItem.receivedQuantity}).`
      );
    }

    await recordReturnDisposition(
      returnItem.return.returnNumber,
      returnItem.variantId,
      sellableQuantity,
      damagedQuantity,
      tx
    );

    const inspectionStatus =
      sellableQuantity > 0
        ? ReturnInspectionStatus.APPROVED
        : ReturnInspectionStatus.REJECTED;

    const savedItem = await tx.returnItem.update({
      where: { id: returnItemId },
      data: {
        sellableQuantity,
        damagedQuantity,
        inspectionStatus,
        inspectedById: actorId,
        inspectedAt: new Date(),
      },
    });

    const otherPending = returnItem.return.items.some(
      (i) => i.id !== returnItemId && i.inspectionStatus === ReturnInspectionStatus.PENDING
    );

    if (!otherPending) {
      await tx.return.update({
        where: { id: returnItem.returnId },
        data: { status: ReturnStatus.CLOSED },
      });
      await tx.order.update({
        where: { id: returnItem.return.order.id },
        data: { status: OrderStatus.RETURNED },
      });
    } else {
      await tx.return.update({
        where: { id: returnItem.returnId },
        data: { status: ReturnStatus.INSPECTED },
      });
    }

    return { savedItem, variantId: returnItem.variantId, returnId: returnItem.returnId };
  });

  await logAudit({
    userId: actorId,
    action: "update",
    entityType: "return_item",
    entityId: returnItemId,
    newValue: { sellableQuantity, damagedQuantity },
  });

  return updated;
}

