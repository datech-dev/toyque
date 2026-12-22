"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { OrderChannel, UserRole } from "@prisma/client";
import { pushAmazonShipmentTracking } from "@/services/amazon.service";
import { pushMeeshoDispatch } from "@/services/meesho.service";
import {
  createDelhiveryShipment,
  generateDelhiveryShippingLabel,
  syncDelhiveryTrackingStatus,
} from "@/services/delhivery.service";

/**
 * Auto-generate standard tracking URLs for major Indian couriers if not provided
 */
function generateCourierTrackingUrl(courier: string, awb: string): string {
  const c = courier.trim().toLowerCase();
  const cleanAwb = encodeURIComponent(awb.trim());

  if (c.includes("delhivery")) {
    return `https://www.delhivery.com/track/package/${cleanAwb}`;
  }
  if (c.includes("bluedart") || c.includes("blue dart")) {
    return `https://www.bluedart.com/tracking?numbers=${cleanAwb}`;
  }
  if (c.includes("shiprocket")) {
    return `https://shiprocket.co/tracking/${cleanAwb}`;
  }
  if (c.includes("india post") || c.includes("speed post")) {
    return `https://www.indiapost.gov.in/_layouts/15/dpt.cpt.trackconsignment/numeric/trackconsignment.aspx`;
  }
  if (c.includes("dtdc")) {
    return `https://www.dtdc.in/tracking/shipment-tracking.asp?strCnno=${cleanAwb}`;
  }
  if (c.includes("xpressbees")) {
    return `https://www.xpressbees.com/track?awb=${cleanAwb}`;
  }
  if (c.includes("shadowfax")) {
    return `https://tracker.shadowfax.in/track?orderId=${cleanAwb}`;
  }
  return "";
}

interface UpdateTrackingInput {
  orderId: string;
  courierName: string;
  trackingNumber: string;
  trackingUrl?: string;
  markDispatched?: boolean;
}

/**
 * Server action to update or save courier tracking information on an order
 * Guarded by staff authentication.
 */
export async function updateOrderTrackingAction(input: UpdateTrackingInput) {
  const session = await auth();
  const user = session?.user as { id?: string; role?: UserRole } | undefined;
  const role = user?.role;

  if (!session?.user || (role !== UserRole.OWNER && role !== UserRole.ADMIN && role !== UserRole.STAFF)) {
    return { success: false, error: "Unauthorized. Staff privileges required." };
  }

  try {
    const { orderId, courierName, trackingNumber, trackingUrl, markDispatched } = input;

    const existingOrder = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!existingOrder) {
      return { success: false, error: "Order not found." };
    }

    const computedTrackingUrl =
      trackingUrl?.trim() ||
      generateCourierTrackingUrl(courierName, trackingNumber) ||
      (existingOrder as any).trackingUrl ||
      null;

    const dataToUpdate: any = {
      courierName: courierName.trim(),
      trackingNumber: trackingNumber.trim(),
      trackingUrl: computedTrackingUrl,
    };

    if (markDispatched && existingOrder.status !== "DISPATCHED" && existingOrder.status !== "DELIVERED") {
      dataToUpdate.status = "DISPATCHED";
      dataToUpdate.dispatchedAt = new Date();
    }

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: dataToUpdate,
    });

    // Non-blocking marketplace tracking push when marking marketplace orders dispatched
    if (markDispatched && existingOrder.channelOrderId && trackingNumber.trim()) {
      if (existingOrder.channel === OrderChannel.AMAZON_INDIA) {
        pushAmazonShipmentTracking({
          amazonOrderId: existingOrder.channelOrderId,
          carrierName: courierName.trim(),
          trackingNumber: trackingNumber.trim(),
          items: existingOrder.items
            .filter((it) => Boolean(it.externalLineId))
            .map((it) => ({
              orderItemId: it.externalLineId!,
              quantity: it.quantity,
            })),
        }).catch((e) => console.warn("[Amazon Tracking Sync]", e));
      } else if (existingOrder.channel === OrderChannel.MEESHO) {
        pushMeeshoDispatch({
          subOrderId: existingOrder.channelOrderId,
          courierName: courierName.trim(),
          trackingNumber: trackingNumber.trim(),
        }).catch((e) => console.warn("[Meesho Dispatch Sync]", e));
      }
    }

    revalidatePath(`/orders/${orderId}`);
    revalidatePath("/orders");
    revalidatePath("/track-order");
    revalidatePath("/account");

    return { success: true, data: updated };
  } catch (err: unknown) {
    console.error("Error updating order tracking:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update courier tracking information.",
    };
  }
}

/**
 * Server action to save or attach official courier shipping label URL
 */
export async function updateShippingLabelAction(orderId: string, shippingLabelUrl: string) {
  const session = await auth();
  const user = session?.user as { id?: string; role?: UserRole } | undefined;
  const role = user?.role;

  if (!session?.user || (role !== UserRole.OWNER && role !== UserRole.ADMIN && role !== UserRole.STAFF)) {
    return { success: false, error: "Unauthorized. Staff privileges required." };
  }

  try {
    const updated = await prisma.order.update({
      where: { id: orderId },
      data: {
        shippingLabelUrl: shippingLabelUrl.trim() || null,
      },
    });

    revalidatePath(`/orders/${orderId}`);
    return { success: true, data: updated };
  } catch (err: unknown) {
    console.error("Error saving shipping label:", err);
    return {
      success: false,
      error: "Failed to update shipping label URL.",
    };
  }
}

/**
 * Manually trigger or retry Delhivery shipment creation + label generation from dashboard.
 */
export async function createDelhiveryShipmentAction(orderId: string) {
  const session = await auth();
  const user = session?.user as { id?: string; role?: UserRole } | undefined;
  const role = user?.role;

  if (!session?.user || (role !== UserRole.OWNER && role !== UserRole.ADMIN && role !== UserRole.STAFF)) {
    return { success: false, error: "Unauthorized. Staff privileges required." };
  }

  const res = await createDelhiveryShipment(orderId);
  if (res.success) {
    revalidatePath(`/orders/${orderId}`);
    revalidatePath("/orders");
    revalidatePath("/track-order");
  }
  return res;
}

/**
 * Fetch/regenerate the official 4x6 Delhivery shipping label PDF.
 */
export async function generateDelhiveryLabelAction(orderId: string) {
  const session = await auth();
  const user = session?.user as { id?: string; role?: UserRole } | undefined;
  const role = user?.role;

  if (!session?.user || (role !== UserRole.OWNER && role !== UserRole.ADMIN && role !== UserRole.STAFF)) {
    return { success: false, error: "Unauthorized. Staff privileges required." };
  }

  const res = await generateDelhiveryShippingLabel(orderId);
  if (res.success) {
    revalidatePath(`/orders/${orderId}`);
  }
  return res;
}

/**
 * Pull live tracking events from Delhivery and sync order status in DB.
 */
export async function refreshDelhiveryTrackingAction(orderId: string) {
  const session = await auth();
  const user = session?.user as { id?: string; role?: UserRole } | undefined;
  const role = user?.role;

  if (!session?.user || (role !== UserRole.OWNER && role !== UserRole.ADMIN && role !== UserRole.STAFF)) {
    return { success: false, error: "Unauthorized. Staff privileges required." };
  }

  const res = await syncDelhiveryTrackingStatus(orderId);
  if (res.success) {
    revalidatePath(`/orders/${orderId}`);
    revalidatePath("/orders");
    revalidatePath("/track-order");
  }
  return res;
}
