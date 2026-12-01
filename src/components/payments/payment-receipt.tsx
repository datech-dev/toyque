"use client";

import React from "react";
import { RuhaAuraBill, BillData } from "@/components/billing/ruha-aura-bill";

interface PaymentReceiptProps {
  payment: {
    id: string;
    paymentNumber: string;
    amount: number | any;
    method?: string;
    provider?: string;
    type?: string;
    referenceNumber?: string | null;
    providerTransactionId?: string | null;
    notes?: string | null;
    createdAt: Date | string;
    order: {
      id: string;
      orderNumber: string;
      createdAt?: Date | string;
      orderDate?: Date | string;
      channel?: string;
      subtotalAmount?: number | any;
      subtotal?: number | any;
      taxAmount?: number | any;
      discountAmount?: number | any;
      shippingAmount?: number | any;
      totalAmount?: number | any;
      total?: number | any;
      status: string;
      paymentStatus: string;
      shippingName?: string;
      shippingPhone?: string;
      shippingAddressLine1?: string;
      shippingCity?: string;
      shippingState?: string;
      shippingPincode?: string;
      items: Array<{
        id: string;
        quantity: number;
        sellingPriceSnapshot?: number | any;
        unitPrice?: number | any;
        totalPrice?: number | any;
        description?: string;
        variant?: {
          sku: string;
          variantName: string;
          barcode?: string | null;
          product: {
            name: string;
          };
        };
      }>;
      customer?: {
        fullName: string;
        phone: string | null;
      };
    };
    customer?: {
      fullName: string;
      phone: string | null;
    };
  };
}

export function PaymentReceipt({ payment }: PaymentReceiptProps) {
  const { order } = payment;
  const customer = payment.customer || order.customer || {
    fullName: order.shippingName || "Walk-in Customer",
    phone: order.shippingPhone || null,
  };

  const address = order.shippingAddressLine1
    ? `${order.shippingAddressLine1}, ${order.shippingCity || ""} ${order.shippingState || ""} - ${order.shippingPincode || ""}`
    : undefined;

  const subtotal = Number(order.subtotalAmount ?? order.subtotal ?? payment.amount);
  const discount = Number(order.discountAmount ?? 0);
  const shipping = Number(order.shippingAmount ?? 0);
  const total = Number(order.totalAmount ?? order.total ?? payment.amount);

  const billItems = (order.items || []).map((it, idx) => {
    const productName = it.variant?.product?.name || it.description || `Item #${idx + 1}`;
    const variantName = it.variant?.variantName;
    const sku = it.variant?.sku || `SKU-${idx + 1}`;
    const barcode = it.variant?.barcode;
    const unitPrice = Number(it.sellingPriceSnapshot ?? it.unitPrice ?? 0);
    const totalPrice = Number(it.totalPrice ?? unitPrice * it.quantity);

    return {
      id: it.id,
      productName,
      variantName,
      sku,
      barcode,
      quantity: it.quantity,
      unitPrice,
      totalPrice,
    };
  });

  const billData: BillData = {
    orderNumber: order.orderNumber,
    createdAt: payment.createdAt || order.createdAt || new Date(),
    customerName: customer.fullName,
    customerPhone: customer.phone,
    shippingAddress: address,
    channel: order.channel,
    paymentMethod: payment.provider || payment.method || "POS_CASH",
    paymentNumber: payment.paymentNumber,
    subtotal,
    discount,
    shipping,
    taxAmount: Number(order.taxAmount ?? 0),
    total,
    items: billItems,
    notes: payment.notes,
  };

  return (
    <div className="p-4 sm:p-6">
      <RuhaAuraBill
        bill={billData}
        showBackLink
        backHref="/payments"
        backLabel="Back to Payments"
      />
    </div>
  );
}
