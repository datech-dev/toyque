import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { notFound, redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { Printer, ArrowLeft, ShieldCheck, Package, MapPin, Truck } from "lucide-react";
import Link from "next/link";
import { PrintButton } from "./print-button";

export const dynamic = "force-dynamic";

interface LabelPageProps {
  params: Promise<{ id: string }>;
}

export default async function OrderLabelPage({ params }: LabelPageProps) {
  const { id } = await params;
  const session = await auth();

  if (!session?.user) {
    redirect(`/login?callbackUrl=/orders/${id}/label`);
  }

  const user = session.user as { role?: UserRole };
  const role = user.role;
  if (role !== UserRole.OWNER && role !== UserRole.ADMIN && role !== UserRole.STAFF) {
    redirect("/dashboard");
  }

  const order = await prisma.order.findUnique({
    where: { id },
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
    notFound();
  }

  const business = await prisma.businessSetting.findMany({
    where: {
      key: {
        in: ["store_name", "store_address", "store_phone", "store_pincode", "store_city", "store_state"],
      },
    },
  });

  const settingsMap = Object.fromEntries(business.map((s: { key: string; value: string }) => [s.key, s.value]));
  const storeName = settingsMap.store_name || "Ruha Aura Boutique";
  const storeAddress = settingsMap.store_address || "No. 14, Khader Nawaz Khan Road, Nungambakkam";
  const storeCity = settingsMap.store_city || "Chennai";
  const storeState = settingsMap.store_state || "Tamil Nadu";
  const storePincode = settingsMap.store_pincode || "600006";
  const storePhone = settingsMap.store_phone || "+91 98401 23456";

  const totalItems = order.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen bg-stone-100 p-4 sm:p-8 font-sans print:p-0 print:bg-white text-stone-900">
      {/* Top action bar (hidden during print) */}
      <div className="max-w-2xl mx-auto mb-6 flex items-center justify-between print:hidden">
        <Link
          href={`/orders/${order.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900 bg-white px-3 py-2 rounded-lg border border-stone-200 shadow-2xs"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Order #{order.orderNumber}</span>
        </Link>

        <div className="flex items-center gap-2">
          {order.shippingLabelUrl && (
            <a
              href={order.shippingLabelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-300 px-3 py-2 rounded-lg hover:bg-emerald-100"
            >
              <Truck className="w-4 h-4" />
              <span>Official Courier Label</span>
            </a>
          )}
          <PrintButton />
        </div>
      </div>

      {/* 4x6" Printable Label Card */}
      <div className="max-w-[420px] mx-auto bg-white border-2 border-dashed border-stone-400 rounded-xl p-6 shadow-sm print:shadow-none print:border-black print:rounded-none print:max-w-none print:w-[4in] print:min-h-[6in] print:p-4 space-y-4">
        {/* Label Header */}
        <div className="border-b-2 border-stone-900 pb-3 flex items-start justify-between">
          <div>
            <h1 className="font-serif font-bold text-xl tracking-wide uppercase text-stone-900">
              {storeName}
            </h1>
            <p className="text-[10px] text-stone-600 font-mono">
              INTERNAL PACKING &amp; ADDRESS LABEL
            </p>
          </div>
          <div className="text-right">
            <span className="inline-block text-[9px] font-bold uppercase tracking-wider bg-stone-900 text-white px-2 py-0.5 rounded">
              {order.payments.some((p) => p.provider === "COD") ? "C.O.D. PARCEL" : "PREPAID"}
            </span>
            <p className="text-[10px] text-stone-500 font-mono mt-0.5">
              Items: {totalItems}
            </p>
          </div>
        </div>

        {/* Order Barcode / Number */}
        <div className="text-center py-2 bg-stone-50 rounded border border-stone-200 print:bg-transparent print:border-stone-800">
          <p className="font-mono font-bold text-base tracking-wider text-stone-900">
            {order.orderNumber}
          </p>
          {/* Simulated Code128 Barcode Visual */}
          <div className="h-9 my-1 mx-auto flex items-end justify-center gap-[2px] opacity-85 print:opacity-100">
            {Array.from({ length: 42 }).map((_, i) => (
              <span
                key={i}
                className="bg-black inline-block"
                style={{
                  width: (i % 3 === 0 ? "3px" : i % 2 === 0 ? "1.5px" : "2px"),
                  height: "100%",
                }}
              />
            ))}
          </div>
          <p className="text-[9px] text-stone-500 font-mono">
            Date: {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
          </p>
        </div>

        {/* Ship To (Customer Address Snapshot) */}
        <div className="border-2 border-stone-900 rounded p-3 space-y-1">
          <div className="flex items-center justify-between border-b border-stone-200 pb-1 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-600 flex items-center gap-1">
              <MapPin className="w-3 h-3 text-stone-800" /> SHIP TO (CONSIGNEE):
            </span>
            <span className="font-mono font-bold text-xs text-stone-900">
              PIN: {order.shippingPincode}
            </span>
          </div>

          <p className="font-bold text-sm text-stone-900 leading-tight">
            {order.shippingName}
          </p>
          <p className="text-xs text-stone-800 leading-snug">
            {order.shippingAddressLine1}
          </p>
          {order.shippingAddressLine2 && (
            <p className="text-xs text-stone-700 leading-snug">
              {order.shippingAddressLine2}
            </p>
          )}
          <p className="text-xs font-semibold text-stone-900">
            {order.shippingCity}, {order.shippingState} - {order.shippingPincode}
          </p>
          <p className="text-xs font-mono font-bold text-stone-900 pt-1 border-t border-stone-200">
            Phone: {order.shippingPhone}
          </p>
        </div>

        {/* Packing Checklist */}
        <div className="border border-stone-300 rounded p-2.5 text-xs space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold text-stone-700 border-b border-stone-200 pb-1">
            <span className="flex items-center gap-1">
              <Package className="w-3 h-3" /> CONTENTS CHECKLIST
            </span>
            <span>QTY</span>
          </div>
          <div className="space-y-1 divide-y divide-stone-100">
            {order.items.map((item) => (
              <div key={item.id} className="pt-1 flex items-start justify-between text-[11px]">
                <div className="pr-2">
                  <span className="font-medium text-stone-900 block leading-tight">
                    {item.variant.product.name}
                  </span>
                  <span className="text-[10px] text-stone-500 font-mono">
                    SKU: {item.variant.sku} {item.variant.sizeOrStyle ? `• ${item.variant.sizeOrStyle}` : ""}
                  </span>
                </div>
                <span className="font-mono font-bold text-stone-900 shrink-0">
                  × {item.quantity}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Courier / AWB Info if assigned */}
        {order.courierName && (
          <div className="bg-stone-50 border border-stone-200 rounded p-2 text-center text-xs print:bg-transparent">
            <span className="text-[9px] uppercase tracking-wider text-stone-500 block font-semibold">
              Assigned Courier Partner
            </span>
            <span className="font-bold text-stone-900">
              {order.courierName}
            </span>
            {order.trackingNumber && (
              <span className="font-mono block text-[11px] text-stone-700">
                AWB: {order.trackingNumber}
              </span>
            )}
          </div>
        )}

        {/* Return Address (Consignor) */}
        <div className="border-t border-stone-300 pt-2 text-[10px] text-stone-600 space-y-0.5 leading-tight">
          <span className="font-bold uppercase tracking-wider text-stone-700 block">
            Return Address (If Undelivered):
          </span>
          <p className="font-semibold text-stone-900">{storeName}</p>
          <p>{storeAddress}, {storeCity}, {storeState} - {storePincode}</p>
          <p className="font-mono">Helpline: {storePhone}</p>
        </div>

        {/* Disclaimer Note */}
        <div className="pt-1 text-[8.5px] text-stone-400 text-center uppercase tracking-wider border-t border-dashed border-stone-200">
          Internal fulfillment slip • Official courier postage label must be affixed for transit
        </div>
      </div>
    </div>
  );
}
