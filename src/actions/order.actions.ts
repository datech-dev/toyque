"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import {
  orderCreateSchema,
  OrderCreateInput,
} from "@/lib/validations/order";
import {
  createOrder,
  packOrderItem,
  dispatchOrder,
} from "@/services/order.service";
import { prisma } from "@/lib/prisma";
import { OrderStatus } from "@prisma/client";

export async function createOrderAction(data: OrderCreateInput) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized. Please sign in." };
  }

  const parsed = orderCreateSchema.safeParse(data);
  if (!parsed.success) {
    return {
      success: false,
      error: "Validation failed",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const order = await createOrder(parsed.data);
    revalidatePath("/orders");
    revalidatePath("/dashboard");
    revalidatePath(`/customers/${data.customerId}`);
    return { success: true, data: order };
  } catch (error) {
    console.error("Failed to create order:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create order.",
    };
  }
}

export async function packOrderItemAction(
  orderId: string,
  orderItemId: string,
  barcodeOrSku: string
) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized. Please sign in." };
  }

  try {
    const result = await packOrderItem(orderId, orderItemId, barcodeOrSku);
    revalidatePath(`/orders/${orderId}`);
    revalidatePath("/packing");
    return { success: true, data: result };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to pack item.",
    };
  }
}

export async function dispatchOrderAction(
  orderId: string,
  courierName: string,
  trackingNumber: string,
  trackingUrl?: string
) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized. Please sign in." };
  }

  try {
    const order = await dispatchOrder(orderId, courierName, trackingNumber, trackingUrl);
    revalidatePath("/orders");
    revalidatePath(`/orders/${orderId}`);
    revalidatePath("/dashboard");
    return { success: true, data: order };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to dispatch order.",
    };
  }
}

export async function cancelOrderAction(orderId: string, reason: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized. Please sign in." };
  }

  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      return { success: false, error: "Order not found" };
    }

    if (order.status === OrderStatus.DISPATCHED || order.status === OrderStatus.DELIVERED) {
      return {
        success: false,
        error: "Cannot cancel order after dispatch. Please process a customer return instead.",
      };
    }

    // Release allocated stock
    await prisma.$transaction(async (tx) => {
      for (const item of order.items) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: {
            availableQuantity: { increment: item.quantity },
          },
        });
      }

      await tx.order.update({
        where: { id: orderId },
        data: {
          status: OrderStatus.CANCELLED,
          cancelledAt: new Date(),
        },
      });
    });

    revalidatePath("/orders");
    revalidatePath(`/orders/${orderId}`);
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to cancel order.",
    };
  }
}

export async function getOrderBillDataAction(orderId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized. Please sign in." };
  }

  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        customer: true,
        payments: true,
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
    });

    if (!order) {
      return { success: false, error: "Order not found" };
    }

    const primaryPayment = order.payments[0];

    const address = order.shippingAddressLine1
      ? `${order.shippingAddressLine1}, ${order.shippingCity || ""} ${order.shippingState || ""} - ${order.shippingPincode || ""}`
      : undefined;

    const billItems = order.items.map((it) => ({
      id: it.id,
      productName: it.variant.product.name,
      variantName: it.variant.variantName,
      sku: it.variant.sku,
      barcode: it.variant.barcode,
      quantity: it.quantity,
      unitPrice: Number(it.sellingPriceSnapshot),
      totalPrice: Number(it.sellingPriceSnapshot) * it.quantity,
    }));

    return {
      success: true,
      data: {
        orderNumber: order.orderNumber,
        createdAt: order.createdAt,
        customerName: order.customer.fullName || order.shippingName || "Customer",
        customerPhone: order.customer.phone || order.shippingPhone,
        shippingAddress: address,
        channel: order.channel,
        paymentMethod: primaryPayment?.provider || "PAID",
        paymentNumber: primaryPayment?.paymentNumber,
        subtotal: Number(order.subtotalAmount),
        discount: Number(order.discountAmount),
        shipping: Number(order.shippingAmount),
        total: Number(order.totalAmount),
        items: billItems,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to load order bill.",
    };
  }
}
