import { prisma } from "@/lib/prisma";
import { Prisma, InventoryState, InventoryDestinationState } from "@prisma/client";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { ACTIVE_MASTER_VARIANT_WHERE } from "@/lib/pim/catalog-scope";

export interface StockReservationItem {
  variantId: string;
  quantity: number;
}

/**
 * Toyque Finished-Goods Inventory Service
 * Deterministic multi-item row locking (ORDER BY id ASC FOR UPDATE)
 * prevents race conditions and deadlocks across concurrent multi-channel checkouts.
 */

/**
 * Sorts items by variantId ascending to guarantee consistent acquisition lock order.
 */
function sortItems<T extends { variantId: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => a.variantId.localeCompare(b.variantId));
}

/**
 * Reserve stock for an online checkout intent (15-minute soft hold).
 * Decrements Available, increments Reserved.
 */
export async function reserveStock(
  items: StockReservationItem[],
  operationReference: string,
  tx?: Prisma.TransactionClient
) {
  const client = tx || prisma;
  const sorted = sortItems(items);

  const executeInTransaction = async (trx: Prisma.TransactionClient) => {
    for (const item of sorted) {
      if (item.quantity <= 0) continue;

      // Deterministic row locking
      const [variant] = await trx.$queryRaw<
        { id: string; available_quantity: number; reserved_quantity: number }[]
      >`
        SELECT id, available_quantity, reserved_quantity 
        FROM product_variants 
        WHERE id = ${item.variantId} 
        FOR UPDATE
      `;

      if (!variant) {
        throw new NotFoundError("ProductVariant", item.variantId);
      }

      if (variant.available_quantity < item.quantity) {
        throw new ConflictError(
          `Insufficient stock available for variant ${item.variantId}. Requested: ${item.quantity}, Available: ${variant.available_quantity}`
        );
      }

      await trx.productVariant.update({
        where: { id: item.variantId },
        data: {
          availableQuantity: { decrement: item.quantity },
          reservedQuantity: { increment: item.quantity },
        },
      });

      await trx.inventoryTransaction.create({
        data: {
          operationReference,
          variantId: item.variantId,
          sourceState: InventoryState.AVAILABLE,
          destinationState: InventoryDestinationState.RESERVED,
          quantity: item.quantity,
          reason: "Checkout reservation hold (15m TTL)",
        },
      });
    }
  };

  if (tx) {
    await executeInTransaction(tx);
  } else {
    await prisma.$transaction(executeInTransaction);
  }
}

/**
 * Transition reserved stock to allocated upon verified payment capture.
 * Decrements Reserved, increments Allocated. Available quantity is untouched.
 */
export async function allocateReservedStock(
  orderId: string,
  items: StockReservationItem[],
  tx: Prisma.TransactionClient
) {
  const sorted = sortItems(items);

  for (const item of sorted) {
    if (item.quantity <= 0) continue;

    // Lock variant row
    await tx.$queryRaw`
      SELECT id, reserved_quantity, allocated_quantity 
      FROM product_variants 
      WHERE id = ${item.variantId} 
      FOR UPDATE
    `;

    await tx.productVariant.update({
      where: { id: item.variantId },
      data: {
        reservedQuantity: { decrement: item.quantity },
        allocatedQuantity: { increment: item.quantity },
      },
    });

    await tx.inventoryTransaction.create({
      data: {
        operationReference: orderId,
        variantId: item.variantId,
        sourceState: InventoryState.RESERVED,
        destinationState: InventoryDestinationState.ALLOCATED,
        quantity: item.quantity,
        reason: "Payment verified: allocated for packing",
      },
    });
  }
}

/**
 * Direct allocation for COD orders (bypasses Reserved soft hold).
 * Decrements Available, increments Allocated.
 */
export async function allocateCodStock(
  orderId: string,
  items: StockReservationItem[],
  tx: Prisma.TransactionClient
) {
  const sorted = sortItems(items);

  for (const item of sorted) {
    if (item.quantity <= 0) continue;

    const [variant] = await tx.$queryRaw<
      { id: string; available_quantity: number }[]
    >`
      SELECT id, available_quantity 
      FROM product_variants 
      WHERE id = ${item.variantId} 
      FOR UPDATE
    `;

    if (!variant || variant.available_quantity < item.quantity) {
      throw new ConflictError(
        `Insufficient available stock for COD order on variant ${item.variantId}`
      );
    }

    await tx.productVariant.update({
      where: { id: item.variantId },
      data: {
        availableQuantity: { decrement: item.quantity },
        allocatedQuantity: { increment: item.quantity },
      },
    });

    await tx.inventoryTransaction.create({
      data: {
        operationReference: orderId,
        variantId: item.variantId,
        sourceState: InventoryState.AVAILABLE,
        destinationState: InventoryDestinationState.ALLOCATED,
        quantity: item.quantity,
        reason: "COD order placed: directly allocated for packing",
      },
    });
  }
}

/**
 * Release expired soft hold reservation back to available inventory.
 * Decrements Reserved, increments Available.
 */
export async function releaseReservedStock(
  operationReference: string,
  items: StockReservationItem[],
  tx?: Prisma.TransactionClient
) {
  const client = tx || prisma;
  const sorted = sortItems(items);

  const executeRelease = async (trx: Prisma.TransactionClient) => {
    for (const item of sorted) {
      if (item.quantity <= 0) continue;

      const [variant] = await trx.$queryRaw<
        { id: string; reserved_quantity: number; available_quantity: number }[]
      >`
        SELECT id, reserved_quantity, available_quantity 
        FROM product_variants 
        WHERE id = ${item.variantId} 
        FOR UPDATE
      `;

      if (!variant) continue;

      const releaseQty = Math.min(
        Math.max(0, variant.reserved_quantity),
        item.quantity
      );
      if (releaseQty <= 0) continue;

      await trx.productVariant.update({
        where: { id: item.variantId },
        data: {
          reservedQuantity: { decrement: releaseQty },
          availableQuantity: { increment: releaseQty },
        },
      });

      await trx.inventoryTransaction.create({
        data: {
          operationReference,
          variantId: item.variantId,
          sourceState: InventoryState.RESERVED,
          destinationState: InventoryDestinationState.AVAILABLE,
          quantity: releaseQty,
          reason: "Reservation released: restored to available stock",
        },
      });
    }
  };

  if (tx) {
    await executeRelease(tx);
  } else {
    await prisma.$transaction(executeRelease);
  }
}

/**
 * Late payment recovery: Attempt allocation if stock is available;
 * If exhausted in the interim, flags out-of-stock condition.
 */
export async function recheckAndAllocateLateStock(
  orderId: string,
  items: StockReservationItem[],
  tx: Prisma.TransactionClient
): Promise<{ allocated: boolean; reason?: string }> {
  const sorted = sortItems(items);

  // Check all items under row lock
  for (const item of sorted) {
    const [variant] = await tx.$queryRaw<
      { id: string; available_quantity: number }[]
    >`
      SELECT id, available_quantity 
      FROM product_variants 
      WHERE id = ${item.variantId} 
      FOR UPDATE
    `;

    if (!variant || variant.available_quantity < item.quantity) {
      return {
        allocated: false,
        reason: "PAYMENT_RECEIVED_OUT_OF_STOCK",
      };
    }
  }

  // All available, allocate directly
  for (const item of sorted) {
    await tx.productVariant.update({
      where: { id: item.variantId },
      data: {
        availableQuantity: { decrement: item.quantity },
        allocatedQuantity: { increment: item.quantity },
      },
    });

    await tx.inventoryTransaction.create({
      data: {
        operationReference: orderId,
        variantId: item.variantId,
        sourceState: InventoryState.AVAILABLE,
        destinationState: InventoryDestinationState.ALLOCATED,
        quantity: item.quantity,
        reason: "Late payment recovery: successfully re-allocated from available stock",
      },
    });
  }

  return { allocated: true };
}

/**
 * Order Dispatch: Physical stock exit from warehouse.
 * Decrements Allocated and transitions to DISPATCHED_EXIT.
 */
export async function dispatchOrderStock(
  orderId: string,
  items: StockReservationItem[],
  tx: Prisma.TransactionClient
) {
  const sorted = sortItems(items);

  for (const item of sorted) {
    if (item.quantity <= 0) continue;

    await tx.$queryRaw`
      SELECT id, allocated_quantity 
      FROM product_variants 
      WHERE id = ${item.variantId} 
      FOR UPDATE
    `;

    await tx.productVariant.update({
      where: { id: item.variantId },
      data: {
        allocatedQuantity: { decrement: item.quantity },
      },
    });

    await tx.inventoryTransaction.create({
      data: {
        operationReference: orderId,
        variantId: item.variantId,
        sourceState: InventoryState.ALLOCATED,
        destinationState: InventoryDestinationState.DISPATCHED_EXIT,
        quantity: item.quantity,
        reason: "Order dispatched: physical warehouse stock exit",
      },
    });
  }
}

/**
 * Return Disposition: Record inspected return items into sellable (Available)
 * or damaged (DamagedQuarantine).
 */
export async function recordReturnDisposition(
  returnNumber: string,
  variantId: string,
  sellableQty: number,
  damagedQty: number,
  tx: Prisma.TransactionClient
) {
  const total = sellableQty + damagedQty;
  if (total <= 0) return;

  await tx.$queryRaw`
    SELECT id, return_pending_quantity, available_quantity, damaged_quarantine_quantity 
    FROM product_variants 
    WHERE id = ${variantId} 
    FOR UPDATE
  `;

  await tx.productVariant.update({
    where: { id: variantId },
    data: {
      returnPendingQuantity: { decrement: total },
      ...(sellableQty > 0 ? { availableQuantity: { increment: sellableQty } } : {}),
      ...(damagedQty > 0 ? { damagedQuarantineQuantity: { increment: damagedQty } } : {}),
    },
  });

  if (sellableQty > 0) {
    await tx.inventoryTransaction.create({
      data: {
        operationReference: returnNumber,
        variantId,
        sourceState: InventoryState.RETURN_PENDING,
        destinationState: InventoryDestinationState.AVAILABLE,
        quantity: sellableQty,
        reason: "Return inspection approved: restocked to available",
      },
    });
  }

  if (damagedQty > 0) {
    await tx.inventoryTransaction.create({
      data: {
        operationReference: returnNumber,
        variantId,
        sourceState: InventoryState.RETURN_PENDING,
        destinationState: InventoryDestinationState.DAMAGED_QUARANTINE,
        quantity: damagedQty,
        reason: "Return inspection completed: damaged quarantined",
      },
    });
  }
}

/**
 * Stock Intake (Purchase Receiving)
 */
export async function intakeStock(params: {
  variantId: string;
  quantity: number;
  unitCostPrice?: number;
  referenceNumber: string;
  userId?: string;
}) {
  const { variantId, quantity, unitCostPrice, referenceNumber, userId } = params;
  if (quantity <= 0) throw new Error("Intake quantity must be greater than zero");

  return await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`
      SELECT id FROM product_variants WHERE id = ${variantId} FOR UPDATE
    `;

    const updated = await tx.productVariant.update({
      where: { id: variantId },
      data: {
        availableQuantity: { increment: quantity },
        ...(unitCostPrice !== undefined ? { costPrice: unitCostPrice } : {}),
      },
    });

    await tx.inventoryTransaction.create({
      data: {
        operationReference: referenceNumber,
        variantId,
        sourceState: InventoryState.NONE,
        destinationState: InventoryDestinationState.AVAILABLE,
        quantity,
        reason: `Stock intake / PO receipt: ${referenceNumber}`,
        performedById: userId ?? null,
      },
    });

    return updated;
  });
}

/**
 * Batch Stock Intake (Multi-Item Purchase Order Receiving)
 * Sorts variant IDs deterministically before acquiring row locks.
 */
export async function intakeBatchStock(params: {
  referenceNumber: string;
  supplierName?: string;
  notes?: string;
  userId?: string;
  items: Array<{
    variantId: string;
    quantity: number;
    unitCostPrice?: number;
  }>;
}) {
  const { referenceNumber, supplierName, notes, userId, items } = params;
  if (!referenceNumber.trim()) {
    throw new Error("PO / Reference number is required");
  }
  if (!items || items.length === 0) {
    throw new Error("At least one product is required in the purchase order");
  }
  for (const item of items) {
    if (item.quantity <= 0) {
      throw new Error("All item quantities must be greater than zero");
    }
  }

  const sorted = sortItems(items);
  const details = [
    supplierName?.trim() ? `Supplier: ${supplierName.trim()}` : null,
    notes?.trim() ? notes.trim() : null,
  ]
    .filter(Boolean)
    .join(" | ");
  const reason = details
    ? `PO receipt (${referenceNumber.trim()}) - ${details}`
    : `Stock intake / PO receipt: ${referenceNumber.trim()}`;

  return await prisma.$transaction(async (tx) => {
    const updatedVariants = [];
    for (const item of sorted) {
      await tx.$queryRaw`
        SELECT id FROM product_variants WHERE id = ${item.variantId} FOR UPDATE
      `;

      const updated = await tx.productVariant.update({
        where: { id: item.variantId },
        data: {
          availableQuantity: { increment: item.quantity },
          ...(item.unitCostPrice !== undefined && item.unitCostPrice >= 0
            ? { costPrice: item.unitCostPrice }
            : {}),
        },
      });

      await tx.inventoryTransaction.create({
        data: {
          operationReference: referenceNumber.trim(),
          variantId: item.variantId,
          sourceState: InventoryState.NONE,
          destinationState: InventoryDestinationState.AVAILABLE,
          quantity: item.quantity,
          reason,
          performedById: userId ?? null,
        },
      });

      updatedVariants.push(updated);
    }
    return updatedVariants;
  });
}

/**
 * Stock Adjustment & Damaged Quarantine
 */
export async function adjustStock(params: {
  variantId: string;
  deltaQuantity: number;
  isDamagedWriteOff?: boolean;
  reason: string;
  userId?: string;
}) {
  const { variantId, deltaQuantity, isDamagedWriteOff, reason, userId } = params;

  return await prisma.$transaction(async (tx) => {
    const [variant]: any = await tx.$queryRaw`
      SELECT id, available_quantity, damaged_quarantine_quantity 
      FROM product_variants 
      WHERE id = ${variantId} 
      FOR UPDATE
    `;

    if (!variant) throw new Error("Variant not found");

    const ref = `ADJ-${Date.now().toString().slice(-6)}`;

    if (isDamagedWriteOff) {
      const qty = Math.abs(deltaQuantity);
      if (variant.available_quantity < qty) {
        throw new Error(`Insufficient available stock (${variant.available_quantity}) to write off ${qty} units as damaged`);
      }

      await tx.productVariant.update({
        where: { id: variantId },
        data: {
          availableQuantity: { decrement: qty },
          damagedQuarantineQuantity: { increment: qty },
        },
      });

      await tx.inventoryTransaction.create({
        data: {
          operationReference: ref,
          variantId,
          sourceState: InventoryState.AVAILABLE,
          destinationState: InventoryDestinationState.DAMAGED_QUARANTINE,
          quantity: qty,
          reason: `Damaged write-off: ${reason}`,
          performedById: userId ?? null,
        },
      });
    } else {
      // General count correction
      const newAvailable = variant.available_quantity + deltaQuantity;
      if (newAvailable < 0) {
        throw new Error(`Adjustment would result in negative stock balance (${newAvailable})`);
      }

      await tx.productVariant.update({
        where: { id: variantId },
        data: {
          availableQuantity: { increment: deltaQuantity },
        },
      });

      await tx.inventoryTransaction.create({
        data: {
          operationReference: ref,
          variantId,
          sourceState: deltaQuantity > 0 ? InventoryState.NONE : InventoryState.AVAILABLE,
          destinationState: deltaQuantity > 0 ? InventoryDestinationState.AVAILABLE : InventoryDestinationState.NONE,
          quantity: Math.abs(deltaQuantity),
          reason: `Inventory count adjustment: ${reason}`,
          performedById: userId ?? null,
        },
      });
    }

    return true;
  });
}

export interface InventoryQueryInput {
  search?: string;
  stockStatus?: "all" | "in_stock" | "low_stock" | "out_of_stock";
  page?: number;
  pageSize?: number;
}

export async function getInventoryOverview(query: InventoryQueryInput = {}) {
  const { search, stockStatus = "all", page = 1, pageSize = 25 } = query;

  const where: Prisma.ProductVariantWhereInput = {
    ...ACTIVE_MASTER_VARIANT_WHERE,
  };

  if (search && search.trim() !== "") {
    const term = search.trim();
    where.OR = [
      { sku: { contains: term, mode: "insensitive" } },
      { variantName: { contains: term, mode: "insensitive" } },
      { barcode: { contains: term } },
      { product: { name: { contains: term, mode: "insensitive" } } },
    ];
  }

  if (stockStatus === "in_stock") {
    where.availableQuantity = { gt: 0 };
  } else if (stockStatus === "out_of_stock") {
    where.availableQuantity = { equals: 0 };
  } else if (stockStatus === "low_stock") {
    where.availableQuantity = { gt: 0, lte: 5 };
  }

  const skip = (page - 1) * pageSize;

  const [items, totalCount, statsAgg] = await Promise.all([
    prisma.productVariant.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { sku: "asc" },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            category: { select: { name: true } },
          },
        },
      },
    }),
    prisma.productVariant.count({ where }),
    prisma.productVariant.aggregate({
      where: ACTIVE_MASTER_VARIANT_WHERE,
      _sum: {
        availableQuantity: true,
        reservedQuantity: true,
        allocatedQuantity: true,
        damagedQuarantineQuantity: true,
      },
      _count: {
        id: true,
      },
    }),
  ]);

  const [lowStockCount, outOfStockCount] = await Promise.all([
    prisma.productVariant.count({ where: { ...ACTIVE_MASTER_VARIANT_WHERE, availableQuantity: { gt: 0, lte: 5 } } }),
    prisma.productVariant.count({ where: { ...ACTIVE_MASTER_VARIANT_WHERE, availableQuantity: { equals: 0 } } }),
  ]);

  return {
    items,
    pagination: {
      page,
      pageSize,
      totalCount,
      totalPages: Math.ceil(totalCount / pageSize),
    },
    stats: {
      totalVariants: statsAgg._count.id,
      totalAvailableUnits: statsAgg._sum.availableQuantity || 0,
      totalReservedUnits: statsAgg._sum.reservedQuantity || 0,
      totalAllocatedUnits: statsAgg._sum.allocatedQuantity || 0,
      totalDamagedUnits: statsAgg._sum.damagedQuarantineQuantity || 0,
      lowStockCount,
      outOfStockCount,
    },
  };
}
