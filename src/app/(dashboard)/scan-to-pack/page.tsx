import React from "react";
import { prisma } from "@/lib/prisma";
import { ScanToPackManager } from "@/components/fulfillment/scan-to-pack-manager";
import { OrderStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function ScanToPackPage() {
  const ordersFromDb = await prisma.order.findMany({
    where: {
      status: {
        in: [OrderStatus.CONFIRMED],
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
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 25,
  });

  const initialOrders = ordersFromDb.map((order: any) => ({
    id: order.id,
    orderNumber: order.orderNumber,
    customerName: order.customer?.fullName || "Walk-in Customer",
    channel: order.channel,
    status: order.status,
    items: order.items.map((item: any) => ({
      id: item.id,
      variantId: item.variantId,
      variantSku: item.variant.sku,
      variantBarcode: item.variant.barcode,
      variantName: item.variant.variantName,
      productName: item.variant.product.name,
      quantity: item.quantity,
      packedQuantity: 0,
      isPacked: false,
    })),
  }));

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground font-heading">
          Scan-to-Pack Fulfillment
        </h1>
        <p className="text-sm text-muted-foreground">
          Scan Code 128 barcodes or SKUs to verify and pack customer orders with zero pick-and-pack errors.
        </p>
      </div>

      <ScanToPackManager initialOrders={initialOrders} />
    </div>
  );
}
