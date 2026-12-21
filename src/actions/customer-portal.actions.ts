"use server";

import { revalidatePath } from "next/cache";
import { OrderStatus, ReturnReason, ReturnStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { releaseReservedStock } from "@/services/inventory.service";
import { getNextSequenceNumber } from "@/services/numbering.service";

/**
 * Resolve the Customer record owned by the currently logged-in User.
 */
async function getAuthenticatedCustomer(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, phone: true },
  });
  if (!user) return null;

  const cleanPhone = user.phone ? user.phone.replace(/\D/g, "") : "";
  return prisma.customer.findFirst({
    where: {
      OR: [
        ...(cleanPhone ? [{ phone: cleanPhone }] : []),
        ...(user.email ? [{ email: user.email.toLowerCase() }] : []),
      ],
    },
  });
}

/**
 * Customer self-service order cancellation (allowed only for PENDING_PAYMENT or CONFIRMED).
 * Atomically releases reserved/allocated stock back to AVAILABLE.
 */
export async function cancelCustomerOrderAction(orderId: string, reason?: string) {
  try {
    const user = await requireAuth();
    const customer = await getAuthenticatedCustomer(user.id);
    if (!customer) {
      return { success: false, error: "Customer profile not found." };
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order || order.customerId !== customer.id) {
      return { success: false, error: "Order not found." };
    }

    if (
      order.status !== OrderStatus.PENDING_PAYMENT &&
      order.status !== OrderStatus.CONFIRMED
    ) {
      return {
        success: false,
        error: `Orders in ${order.status} status cannot be cancelled online. Please contact support.`,
      };
    }

    await prisma.$transaction(async (tx) => {
      const stockItems = order.items.map((i) => ({
        variantId: i.variantId,
        quantity: i.quantity,
      }));

      if (order.status === OrderStatus.PENDING_PAYMENT) {
        await releaseReservedStock(order.id, stockItems, tx);
      } else {
        // CONFIRMED: release allocated stock back to available (clamped & deterministically locked)
        const sortedItems = [...stockItems].sort((a, b) =>
          a.variantId.localeCompare(b.variantId)
        );
        for (const item of sortedItems) {
          const [variant] = await tx.$queryRaw<
            { id: string; allocated_quantity: number }[]
          >`
            SELECT id, allocated_quantity FROM product_variants WHERE id = ${item.variantId} FOR UPDATE
          `;
          if (!variant) continue;
          const releaseQty = Math.min(
            Math.max(0, variant.allocated_quantity),
            item.quantity
          );
          if (releaseQty <= 0) continue;
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: {
              allocatedQuantity: { decrement: releaseQty },
              availableQuantity: { increment: releaseQty },
            },
          });
        }
      }

      await tx.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.CANCELLED,
          cancelledAt: new Date(),
        },
      });
    });

    revalidatePath("/account");
    revalidatePath(`/orders/${order.id}`);
    return {
      success: true,
      message: reason
        ? `Order ${order.orderNumber} cancelled (${reason}).`
        : `Order ${order.orderNumber} cancelled.`,
    };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to cancel order.",
    };
  }
}

/**
 * Customer self-service return request for DELIVERED orders.
 * Creates a Return record in REQUESTED status for warehouse inspection.
 */
export async function requestCustomerReturnAction(input: {
  orderId: string;
  reason: ReturnReason;
  notes?: string;
}) {
  try {
    const user = await requireAuth();
    const customer = await getAuthenticatedCustomer(user.id);
    if (!customer) {
      return { success: false, error: "Customer profile not found." };
    }

    const order = await prisma.order.findUnique({
      where: { id: input.orderId },
      include: { items: true, returns: true },
    });

    if (!order || order.customerId !== customer.id) {
      return { success: false, error: "Order not found." };
    }

    if (order.status !== OrderStatus.DELIVERED) {
      return {
        success: false,
        error: "Only delivered orders are eligible for a return request.",
      };
    }

    const existingActiveReturn = order.returns.find(
      (r) => r.status !== ReturnStatus.REJECTED && r.status !== ReturnStatus.CLOSED
    );
    if (existingActiveReturn) {
      return {
        success: false,
        error: `A return request (${existingActiveReturn.returnNumber}) is already active for this order.`,
      };
    }

    const returnNumber = await getNextSequenceNumber("RETURN");
    const created = await prisma.$transaction(async (tx) => {
      const ret = await tx.return.create({
        data: {
          returnNumber,
          orderId: order.id,
          reason: input.reason,
          status: ReturnStatus.REQUESTED,
          notes: input.notes?.trim() || "Customer self-service return request",
          items: {
            create: order.items.map((oi) => ({
              orderItemId: oi.id,
              variantId: oi.variantId,
              receivedQuantity: oi.quantity,
            })),
          },
        },
      });

      await tx.order.update({
        where: { id: order.id },
        data: { status: OrderStatus.RETURN_PENDING },
      });

      return ret;
    });

    revalidatePath("/account");
    revalidatePath("/returns");
    return { success: true, returnNumber: created.returnNumber };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to submit return request.",
    };
  }
}

/**
 * DB-backed wishlist sync for logged-in customers.
 */
export async function getDbWishlistAction() {
  try {
    const user = await requireAuth();
    const items = await prisma.wishlistItem.findMany({
      where: { userId: user.id },
      include: {
        product: {
          include: {
            images: { orderBy: { sortOrder: "asc" }, take: 1 },
            variants: { where: { isActive: true }, take: 1 },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return { success: true, data: items };
  } catch {
    return { success: false, data: [] };
  }
}

export async function toggleDbWishlistAction(productId: string, variantId?: string) {
  try {
    const user = await requireAuth();
    const existing = await prisma.wishlistItem.findUnique({
      where: { userId_productId: { userId: user.id, productId } },
    });
    if (existing) {
      await prisma.wishlistItem.delete({ where: { id: existing.id } });
      return { success: true, wishlisted: false };
    }
    await prisma.wishlistItem.create({
      data: { userId: user.id, productId, variantId: variantId || null },
    });
    return { success: true, wishlisted: true };
  } catch {
    return { success: false };
  }
}
