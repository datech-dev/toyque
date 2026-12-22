import { NextRequest, NextResponse } from "next/server";
import { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  mapDelhiveryStatusToOrderStatus,
  resolveDelhiveryCredentials,
  verifyDelhiveryWebhookSignature,
} from "@/services/delhivery.service";

/**
 * Delhivery Shipment Status Webhook
 * - Verifies HMAC-SHA256 or shared-secret header when delhivery_webhook_secret is configured
 * - Rejects invalid signatures with HTTP 401 and zero DB mutations
 * - Deduplicates via webhook_events UNIQUE(provider, event_id)
 * - Updates Order.status, dispatchedAt, and deliveredAt as shipment progresses
 */
export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const creds = await resolveDelhiveryCredentials();

    const signatureHeader =
      request.headers.get("x-delhivery-signature") ||
      request.headers.get("x-webhook-signature") ||
      request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ||
      request.headers.get("token");

    if (
      creds.webhookSecret &&
      !verifyDelhiveryWebhookSignature(rawBody, signatureHeader, creds.webhookSecret)
    ) {
      return NextResponse.json(
        { error: "Invalid Delhivery webhook signature" },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody || "{}");
    const shipment =
      payload?.Shipment || payload?.ShipmentData?.[0]?.Shipment || payload;

    const waybill = String(
      shipment?.AWB || shipment?.Waybill || payload?.waybill || ""
    ).trim();
    const referenceNo = String(
      shipment?.ReferenceNo || shipment?.order || payload?.orderNumber || ""
    ).trim();
    const rawStatus = String(
      shipment?.Status?.Status || shipment?.Status || payload?.status || ""
    ).trim();
    const statusType = String(
      shipment?.Status?.StatusType || shipment?.StatusType || ""
    ).trim();
    const statusTime =
      shipment?.Status?.StatusDateTime ||
      shipment?.StatusDateTime ||
      payload?.timestamp ||
      "";

    const eventId = String(
      payload?.event_id ||
        payload?.eventId ||
        `dlv_${waybill || referenceNo}_${rawStatus}_${statusTime || Date.now()}`
    );

    try {
      await prisma.webhookEvent.create({
        data: {
          provider: "DELHIVERY",
          eventId,
          payload,
          status: "COMPLETED",
          processedAt: new Date(),
        },
      });
    } catch {
      return NextResponse.json(
        { status: "ok", duplicate: true },
        { status: 200 }
      );
    }

    if (!waybill && !referenceNo) {
      return NextResponse.json(
        { status: "ok", ignored: true, reason: "Missing waybill or referenceNo" },
        { status: 200 }
      );
    }

    const order = await prisma.order.findFirst({
      where: {
        OR: [
          ...(waybill ? [{ trackingNumber: waybill }] : []),
          ...(referenceNo ? [{ orderNumber: referenceNo }] : []),
        ],
      },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        dispatchedAt: true,
        deliveredAt: true,
      },
    });

    if (!order) {
      return NextResponse.json(
        { status: "ok", ignored: true, reason: "Order not found" },
        { status: 200 }
      );
    }

    const mappedStatus = mapDelhiveryStatusToOrderStatus(rawStatus, statusType);
    const updateData: {
      status?: OrderStatus;
      dispatchedAt?: Date;
      deliveredAt?: Date;
    } = {};

    const parsedDate = statusTime ? new Date(statusTime) : new Date();
    const validDate = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;

    if (
      mappedStatus === OrderStatus.DELIVERED &&
      order.status !== OrderStatus.DELIVERED
    ) {
      updateData.status = OrderStatus.DELIVERED;
      updateData.deliveredAt = validDate;
      if (!order.dispatchedAt) {
        updateData.dispatchedAt = validDate;
      }
    } else if (
      mappedStatus === OrderStatus.DISPATCHED &&
      order.status !== OrderStatus.DISPATCHED &&
      order.status !== OrderStatus.DELIVERED &&
      order.status !== OrderStatus.RETURN_PENDING &&
      order.status !== OrderStatus.RETURNED
    ) {
      updateData.status = OrderStatus.DISPATCHED;
      if (!order.dispatchedAt) {
        updateData.dispatchedAt = validDate;
      }
    } else if (
      mappedStatus === OrderStatus.RETURN_PENDING &&
      order.status !== OrderStatus.RETURN_PENDING &&
      order.status !== OrderStatus.RETURNED
    ) {
      updateData.status = OrderStatus.RETURN_PENDING;
    }

    if (Object.keys(updateData).length > 0) {
      await prisma.order.update({
        where: { id: order.id },
        data: updateData,
      });
    }

    return NextResponse.json(
      {
        status: "ok",
        orderNumber: order.orderNumber,
        updatedStatus: updateData.status || order.status,
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    console.error("[DELHIVERY WEBHOOK ERROR]", err);
    return NextResponse.json(
      {
        status: "error",
        message: err instanceof Error ? err.message : "Invalid payload",
      },
      { status: 400 }
    );
  }
}
