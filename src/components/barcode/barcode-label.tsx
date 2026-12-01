"use client";

import React from "react";

export type LabelSize = "50x25" | "50x38" | "a4-24" | "a4-30";

export interface BarcodeLabelData {
  variantId: string;
  brand: string;
  productName: string;
  variantName: string;
  sku: string;
  barcode: string;
  barcodeSvg: string;
  sellingPrice: number;
  mrp: number | null;
  quantity?: number;
}

interface BarcodeLabelProps {
  label: BarcodeLabelData;
  size: LabelSize;
  className?: string;
}

/**
 * Minimal Barcode Label Component
 * Strictly renders ONLY the scannable barcode and its SKU text underneath.
 * Per specification: Logo, brand, product name, variant, price, MRP, and extra text are removed.
 * Applies across Thermal Labels (50x25, 50x38) and A4 Sticker Sheets (24-up, 30-up).
 */
export function BarcodeLabel({ label, size, className = "" }: BarcodeLabelProps) {
  const { sku, barcode, barcodeSvg } = label;
  const displaySku = sku || barcode;

  if (size === "50x25") {
    // 50mm x 25mm Compact Thermal Label
    return (
      <div
        className={`bg-white text-black border border-neutral-300 rounded-xs p-1.5 flex flex-col items-center justify-center overflow-hidden shadow-xs print:shadow-none print:border-none print:m-0 print:p-1.5 w-[50mm] h-[25mm] max-w-[50mm] max-h-[25mm] box-border leading-tight select-none ${className}`}
        style={{ breakInside: "avoid", pageBreakInside: "avoid" }}
      >
        {/* Scannable Barcode SVG */}
        <div
          className="w-full max-w-full flex items-center justify-center overflow-hidden h-[16mm] [&>svg]:w-auto [&>svg]:max-w-full [&>svg]:h-full [&>svg]:object-contain"
          dangerouslySetInnerHTML={{ __html: barcodeSvg }}
        />

        {/* Human Readable SKU Underneath */}
        <div className="w-full text-center font-mono font-bold text-[8.5px] tracking-wider text-black pt-1 truncate">
          {displaySku}
        </div>
      </div>
    );
  }

  if (size === "50x38") {
    // 50mm x 38mm Standard Thermal Label
    return (
      <div
        className={`bg-white text-black border border-neutral-300 rounded-xs p-2 flex flex-col items-center justify-center overflow-hidden shadow-xs print:shadow-none print:border-none print:m-0 print:p-2 w-[50mm] h-[38mm] max-w-[50mm] max-h-[38mm] box-border leading-tight select-none ${className}`}
        style={{ breakInside: "avoid", pageBreakInside: "avoid" }}
      >
        {/* Scannable Barcode SVG */}
        <div
          className="w-full max-w-full flex items-center justify-center overflow-hidden h-[26mm] [&>svg]:w-auto [&>svg]:max-w-full [&>svg]:h-full [&>svg]:object-contain"
          dangerouslySetInnerHTML={{ __html: barcodeSvg }}
        />

        {/* Human Readable SKU Underneath */}
        <div className="w-full text-center font-mono font-bold text-[10px] tracking-wider text-black pt-1.5 truncate">
          {displaySku}
        </div>
      </div>
    );
  }

  // A4 Sticker Sheet Layout (24-up: 3x8, or 30-up: 3x10)
  const is30Up = size === "a4-30";
  const heightClass = is30Up ? "h-[27mm] max-h-[27mm]" : "h-[34mm] max-h-[34mm]";
  const barcodeHeightClass = is30Up ? "h-[18mm]" : "h-[24mm]";
  const skuTextClass = is30Up ? "text-[8.5px] pt-1" : "text-[9.5px] pt-1.5";

  return (
    <div
      className={`bg-white text-black border border-neutral-300 rounded-xs p-1.5 flex flex-col items-center justify-center overflow-hidden shadow-2xs print:shadow-none print:border print:border-neutral-200 w-full max-w-full ${heightClass} box-border leading-tight select-none ${className}`}
      style={{ breakInside: "avoid", pageBreakInside: "avoid" }}
    >
      {/* Scannable Barcode SVG */}
      <div
        className={`w-full max-w-full flex items-center justify-center overflow-hidden [&>svg]:w-auto [&>svg]:max-w-full [&>svg]:h-full [&>svg]:object-contain ${barcodeHeightClass}`}
        dangerouslySetInnerHTML={{ __html: barcodeSvg }}
      />

      {/* Human Readable SKU Underneath */}
      <div className={`w-full text-center font-mono font-bold ${skuTextClass} tracking-wider text-black truncate`}>
        {displaySku}
      </div>
    </div>
  );
}
