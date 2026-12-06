"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Printer, Download, ArrowLeft, CheckCircle2, QrCode, FileText, Store } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { generateCode128Svg } from "@/lib/barcode/code128";

export interface BillItem {
  id: string;
  productName: string;
  variantName?: string | null;
  sku: string;
  barcode?: string | null;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface BillData {
  orderNumber: string;
  createdAt: Date | string;
  customerName: string;
  customerPhone?: string | null;
  shippingAddress?: string | null;
  channel?: string;
  paymentMethod: string;
  paymentNumber?: string | null;
  subtotal: number;
  discount: number;
  shipping?: number;
  taxAmount?: number;
  total: number;
  items: BillItem[];
  notes?: string | null;
}

interface RuhaAuraBillProps {
  bill: BillData;
  onClose?: () => void;
  showBackLink?: boolean;
  backHref?: string;
  backLabel?: string;
}

export function RuhaAuraBill({
  bill,
  onClose,
  showBackLink = false,
  backHref = "/pos",
  backLabel = "Back to Register",
}: RuhaAuraBillProps) {
  const [printFormat, setPrintFormat] = useState<"a4" | "thermal">("a4");

  const orderBarcodeSvg = generateCode128Svg(bill.orderNumber, {
    height: 38,
    moduleWidth: 1.6,
    quietZoneModules: 10,
  });

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-4">
      {/* Print-Only Styling */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #ruha-aura-printable-bill, #ruha-aura-printable-bill * {
            visibility: visible;
          }
          #ruha-aura-printable-bill {
            position: absolute;
            left: 0;
            top: 0;
            width: ${printFormat === "thermal" ? "80mm" : "100%"} !important;
            max-width: ${printFormat === "thermal" ? "80mm" : "100%"} !important;
            margin: 0 auto !important;
            padding: ${printFormat === "thermal" ? "3mm" : "8mm"} !important;
            background: white !important;
            box-shadow: none !important;
            border: none !important;
          }
          @page {
            size: ${printFormat === "thermal" ? "80mm auto" : "A4 portrait"};
            margin: ${printFormat === "thermal" ? "0" : "10mm"};
          }
        }
      `}</style>

      {/* Action Controls Bar (Hidden during Print) */}
      <div className="print:hidden bg-card border border-border p-4 rounded-xl shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {showBackLink && (
            <a
              href={backHref}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{backLabel}</span>
            </a>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground border border-border rounded-lg bg-background"
            >
              Close
            </button>
          )}
        </div>

        {/* Format Selector & Print/Download Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex rounded-lg border border-border p-0.5 bg-background text-xs">
            <button
              type="button"
              onClick={() => setPrintFormat("a4")}
              className={`px-3 py-1 rounded-md font-semibold transition-colors ${
                printFormat === "a4"
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              A4 Tax Invoice
            </button>
            <button
              type="button"
              onClick={() => setPrintFormat("thermal")}
              className={`px-3 py-1 rounded-md font-semibold transition-colors ${
                printFormat === "thermal"
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              80mm POS Slip
            </button>
          </div>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-primary text-primary-foreground rounded-lg text-xs font-semibold hover:bg-primary/90 shadow-xs transition-colors"
          >
            <Printer className="w-3.5 h-3.5 text-accent-gold-decorative" />
            <span>Print Bill</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-secondary text-foreground rounded-lg text-xs font-semibold hover:bg-muted border border-border transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-accent-gold-text" />
            <span>Download PDF</span>
          </button>
        </div>
      </div>

      {/* Printable Bill Paper Container */}
      <div
        id="ruha-aura-printable-bill"
        className={`bg-white text-black border border-neutral-200 rounded-xl shadow-md mx-auto transition-all ${
          printFormat === "thermal"
            ? "max-w-[80mm] p-4 text-[11px] leading-tight"
            : "max-w-3xl p-8 text-xs leading-normal"
        }`}
      >
        {/* ============================================================
            1. HEADER SECTION: Brand Logo & Business Details
            ============================================================ */}
        {printFormat === "thermal" ? (
          // Compact Thermal 80mm Header
          <div className="text-center border-b border-black/20 pb-3 mb-3">
            <div className="flex justify-center mb-1">
              <Image
                src="/images/toyque-logo.png"
                alt="Toyque"
                width={110}
                height={35}
                className="object-contain"
                priority
              />
            </div>
            <p className="font-heading font-extrabold text-[12px] uppercase tracking-wider text-black">
              Toyque
            </p>
            <p className="text-[9px] text-neutral-600">
              Children&apos;s Toys, Hair Accessories &amp; Jewellery
            </p>
            <p className="text-[9px] text-neutral-600 mt-0.5">
              124 Express Avenue, Chennai - 600002
            </p>
            <p className="text-[8.5px] text-neutral-500">
              GSTIN: 33AAAAA0000A1Z5 • +91 98765 43210
            </p>
            <div className="mt-2 pt-1 border-t border-dashed border-black/20 flex justify-between font-bold text-[10px]">
              <span>CASH MEMO / BILL</span>
              <span>PAID</span>
            </div>
          </div>
        ) : (
          // Full A4 Tax Invoice Header
          <div className="flex justify-between items-start border-b border-black/20 pb-6 mb-6">
            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <Image
                  src="/images/toyque-logo.png"
                  alt="Toyque"
                  width={140}
                  height={45}
                  className="object-contain"
                  priority
                />
                <div>
                  <h1 className="text-xl font-heading font-extrabold text-[#1F2421] tracking-tight uppercase">
                    Toyque
                  </h1>
                  <p className="text-[11px] font-medium text-neutral-600">
                    Children&apos;s Toys, Hair Accessories &amp; Jewellery
                  </p>
                </div>
              </div>
              <p className="text-[10px] text-neutral-600 pt-2">
                <strong>Retail Store:</strong> 124 Express Avenue, Mount Road, Chennai, Tamil Nadu - 600002
              </p>
              <p className="text-[10px] text-neutral-500">
                GSTIN: 33AAAAA0000A1Z5 • Phone: +91 98765 43210 • hello@toyque.com
              </p>
            </div>

            <div className="text-right space-y-1">
              <span className="inline-block px-3 py-1 bg-emerald-100 text-emerald-900 font-bold text-[10px] rounded-full uppercase tracking-wider">
                Official Tax Invoice
              </span>
              <p className="font-mono font-bold text-sm text-[#1F2421]">
                Invoice #: {bill.orderNumber}
              </p>
              <p className="text-[11px] text-neutral-600">
                Date: {formatDate(bill.createdAt)}
              </p>
              {bill.channel && (
                <p className="text-[10px] text-neutral-500">
                  Channel: <span className="font-semibold uppercase">{bill.channel.replace(/_/g, " ")}</span>
                </p>
              )}
            </div>
          </div>
        )}

        {/* ============================================================
            2. CLIENT & ORDER OVERVIEW
            ============================================================ */}
        <div
          className={`border-b border-black/15 pb-3 mb-4 ${
            printFormat === "thermal"
              ? "space-y-1 text-[9.5px]"
              : "grid grid-cols-2 gap-6 text-xs pb-4"
          }`}
        >
          <div>
            <span className="font-bold uppercase tracking-wider text-[9px] text-neutral-500 block">
              Billed To:
            </span>
            <p className="font-bold text-black text-sm">{bill.customerName}</p>
            {bill.customerPhone && bill.customerPhone !== "0000000000" && (
              <p className="text-neutral-600 font-mono">Mobile: {bill.customerPhone}</p>
            )}
            {bill.shippingAddress && (
              <p className="text-neutral-600 mt-0.5">{bill.shippingAddress}</p>
            )}
          </div>

          <div className={printFormat === "thermal" ? "pt-1 border-t border-dashed border-black/15" : "text-right"}>
            <span className="font-bold uppercase tracking-wider text-[9px] text-neutral-500 block">
              Order Reference:
            </span>
            <p className="font-mono font-bold text-neutral-800">{bill.orderNumber}</p>
            <p className="text-neutral-600">
              Payment Tender: <strong className="text-black uppercase">{bill.paymentMethod}</strong>
            </p>
            {bill.paymentNumber && (
              <p className="text-[10px] font-mono text-neutral-500">
                Payment Ref: {bill.paymentNumber}
              </p>
            )}
          </div>
        </div>

        {/* ============================================================
            3. ITEMISED LINE PRODUCTS TABLE
            ============================================================ */}
        <div className="mb-4 overflow-hidden rounded border border-neutral-300">
          <table className="w-full text-left">
            <thead className="bg-neutral-100 text-neutral-800 font-bold border-b border-neutral-300 text-[10px] uppercase">
              <tr>
                <th className="px-2.5 py-1.5 w-6 text-center">#</th>
                <th className="px-2.5 py-1.5">Item Description</th>
                <th className="px-2.5 py-1.5 text-center">Qty</th>
                <th className="px-2.5 py-1.5 text-right">Price</th>
                <th className="px-2.5 py-1.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {bill.items.map((item, idx) => (
                <tr key={`${item.id}-${idx}`} className="hover:bg-neutral-50">
                  <td className="px-2.5 py-2 text-center text-neutral-500 font-mono text-[9px]">
                    {idx + 1}
                  </td>
                  <td className="px-2.5 py-2">
                    <div className="font-bold text-black">{item.productName}</div>
                    <div className="text-[9px] text-neutral-600 flex items-center gap-2 mt-0.5 font-mono">
                      <span>SKU: {item.sku}</span>
                      {item.variantName && item.variantName !== "Standard" && (
                        <span>• Opt: {item.variantName}</span>
                      )}
                    </div>
                  </td>
                  <td className="px-2.5 py-2 text-center font-bold text-black font-mono">
                    {item.quantity}
                  </td>
                  <td className="px-2.5 py-2 text-right font-mono text-neutral-700">
                    ₹{item.unitPrice.toFixed(2)}
                  </td>
                  <td className="px-2.5 py-2 text-right font-bold text-black font-mono">
                    ₹{(item.unitPrice * item.quantity).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* ============================================================
            4. TOTALS & FINANCIAL SUMMARY
            ============================================================ */}
        <div
          className={`border-t border-neutral-300 pt-3 mb-4 ${
            printFormat === "thermal" ? "space-y-1.5 text-[10px]" : "grid grid-cols-2 gap-6 text-xs pt-4"
          }`}
        >
          {/* Left: Barcode for instant scanner returns / lookup */}
          <div className="flex flex-col items-center justify-center p-2 bg-neutral-50 border border-neutral-200 rounded-lg">
            <div
              className="max-w-full overflow-hidden [&>svg]:w-auto [&>svg]:max-w-full [&>svg]:h-full"
              dangerouslySetInnerHTML={{ __html: orderBarcodeSvg }}
            />
            <span className="font-mono text-[9px] text-neutral-600 font-bold tracking-widest mt-1">
              {bill.orderNumber}
            </span>
          </div>

          {/* Right: Subtotal, Discount, Net Payable */}
          <div className="space-y-1.5 text-right">
            <div className="flex justify-between text-neutral-600">
              <span>Items Subtotal:</span>
              <span className="font-mono font-semibold">₹{bill.subtotal.toFixed(2)}</span>
            </div>

            {bill.discount > 0 && (
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Promotional Discount:</span>
                <span className="font-mono">-₹{bill.discount.toFixed(2)}</span>
              </div>
            )}

            {bill.shipping && bill.shipping > 0 ? (
              <div className="flex justify-between text-neutral-600">
                <span>Shipping Fee:</span>
                <span className="font-mono font-semibold">₹{bill.shipping.toFixed(2)}</span>
              </div>
            ) : null}

            <div className="flex justify-between text-[9px] text-neutral-500 pt-1 border-t border-neutral-200">
              <span>GST (Inclusive @ 18%):</span>
              <span className="font-mono">
                ₹{((bill.total * 0.18) / 1.18).toFixed(2)}
              </span>
            </div>

            <div className="flex justify-between font-extrabold text-sm sm:text-base text-black border-t-2 border-black/80 pt-2">
              <span>NET AMOUNT PAID:</span>
              <span className="font-mono text-[#1F2421]">₹{bill.total.toFixed(2)}</span>
            </div>
            <div className="text-[9px] font-semibold text-emerald-800 uppercase tracking-wider">
              Paid in Full via {bill.paymentMethod}
            </div>
          </div>
        </div>

        {/* ============================================================
            5. FOOTER & POLICIES
            ============================================================ */}
        <div className="text-center border-t border-neutral-300 pt-3 text-[9px] text-neutral-500 space-y-1">
          <p className="font-bold text-neutral-800 text-[10px]">
            Thank you for shopping at Toyque!
          </p>
          <p>
            Toys, hair accessories, and jewellery are crafted and inspected with care.
            For exchange or returns, please bring this original bill within 7 days.
          </p>
          <p className="font-mono text-[8px] text-neutral-400">
            Computer Generated Tax Invoice • No signature required
          </p>
        </div>
      </div>
    </div>
  );
}

