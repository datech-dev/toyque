"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, ArrowRight, CheckCircle2, Maximize2 } from "lucide-react";
import { ExpandableModal } from "./expandable-modal";
import { cn } from "@/lib/utils";

interface LowStockVariant {
  id: string;
  sku: string;
  variantName: string;
  availableQuantity: number;
  product: {
    id: string;
    name: string;
  };
}

interface PendingReturn {
  id: string;
  status: string;
  order: {
    id: string;
    orderNumber: string;
  };
}

interface NeedsAttentionPanelProps {
  lowStockItems: LowStockVariant[];
  pendingReturns: PendingReturn[];
  className?: string;
}

export function NeedsAttentionPanel({
  lowStockItems,
  pendingReturns,
  className,
}: NeedsAttentionPanelProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const maximizeBtnRef = useRef<HTMLButtonElement>(null);
  const totalAlerts = lowStockItems.length + pendingReturns.length;

  return (
    <>
      <div
        className={cn(
          "bg-white rounded-2xl border border-[#EAE4DC] p-4 sm:p-5 shadow-xs flex flex-col justify-between",
          className
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-[#EAE4DC]/60">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold font-heading text-[#202321]">
              Needs Attention
            </h2>
            {totalAlerts > 0 ? (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                {totalAlerts}
              </span>
            ) : (
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                Clear
              </span>
            )}
          </div>

          <button
            ref={maximizeBtnRef}
            onClick={() => setIsExpanded(true)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-[#202321] hover:bg-[#FAF8F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B38B45] transition-colors"
            title="Expand Needs Attention"
            aria-label="Expand Needs Attention"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="py-1 space-y-2.5 flex-1 min-h-0 overflow-y-auto scrollbar-thin flex flex-col justify-center">
          {/* Low-Stock Section */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-semibold text-slate-700 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                Low-Stock Products ({lowStockItems.length})
              </span>
              <Link
                href="/inventory"
                className="text-[10px] font-medium text-[#B38B45] hover:underline"
              >
                Inventory
              </Link>
            </div>

            {lowStockItems.length === 0 ? (
              <p className="text-[11px] text-slate-500 py-1 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                All active variants safely stocked.
              </p>
            ) : (
              <div className="space-y-1">
                {lowStockItems.slice(0, 2).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-1.5 rounded-lg bg-[#FAF8F5] border border-[#EAE4DC]/60 text-xs"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="font-semibold text-[#202321] truncate text-[11px]">
                        {item.product.name}
                      </p>
                      <p className="text-[10px] text-slate-500 font-mono">
                        {item.sku} • {item.variantName}
                      </p>
                    </div>
                    <span className="text-[10px] font-bold font-mono px-1.5 py-0.5 rounded bg-amber-100/80 text-amber-900 shrink-0">
                      {item.availableQuantity} left
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Returns Section */}
          <div className="pt-1.5 border-t border-[#EAE4DC]/50">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-semibold text-slate-700 flex items-center gap-1.5">
                <RotateCcw className="w-3.5 h-3.5 text-slate-600" />
                Returns Awaiting Inspection ({pendingReturns.length})
              </span>
              <Link
                href="/returns"
                className="text-[10px] font-medium text-[#B38B45] hover:underline"
              >
                Returns Hub
              </Link>
            </div>

            {pendingReturns.length === 0 ? (
              <p className="text-[11px] text-slate-500 py-1 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                No returns pending physical inspection.
              </p>
            ) : (
              <div className="space-y-1">
                {pendingReturns.slice(0, 1).map((ret) => (
                  <div
                    key={ret.id}
                    className="flex items-center justify-between p-1.5 rounded-lg bg-[#FAF8F5] border border-[#EAE4DC]/60 text-xs"
                  >
                    <span className="font-mono font-semibold text-[11px] text-[#202321]">
                      {ret.order.orderNumber}
                    </span>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-200 text-slate-800">
                      {ret.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-2 border-t border-[#EAE4DC]/60 text-right">
          <Link
            href="/inventory"
            className="text-[11px] font-semibold text-[#B38B45] hover:underline inline-flex items-center gap-1"
          >
            Manage Inventory &amp; Stock <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {/* Expanded Modal Popup */}
      <ExpandableModal
        isOpen={isExpanded}
        onClose={() => setIsExpanded(false)}
        title="Needs Attention — Operations Queue"
        subtitle={`Critical action items • ${lowStockItems.length} low-stock variants • ${pendingReturns.length} returns pending`}
        triggerRef={maximizeBtnRef}
      >
        <div className="space-y-6">
          {/* Section 1: All Low-Stock Products */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-[#EAE4DC] pb-2">
              <h3 className="text-sm font-bold text-[#202321] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Low-Stock Products &amp; Variants ({lowStockItems.length})
              </h3>
              <Link
                href="/inventory"
                className="text-xs font-semibold text-[#B38B45] hover:underline flex items-center gap-1"
              >
                Stock Intake <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {lowStockItems.length === 0 ? (
              <div className="p-4 bg-emerald-50/60 rounded-xl border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                All active variants in the catalog currently exceed the minimum safety stock threshold.
              </div>
            ) : (
              <div className="border border-[#EAE4DC] rounded-xl overflow-hidden max-h-52 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF8F5] text-slate-600 uppercase font-semibold border-b border-[#EAE4DC] text-[10px] sticky top-0">
                    <tr>
                      <th className="px-3.5 py-2">Product Name</th>
                      <th className="px-3.5 py-2">SKU</th>
                      <th className="px-3.5 py-2">Variant</th>
                      <th className="px-3.5 py-2">Available</th>
                      <th className="px-3.5 py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE4DC]/60">
                    {lowStockItems.map((item) => (
                      <tr key={item.id} className="hover:bg-[#FAF8F5]/80">
                        <td className="px-3.5 py-2.5 font-semibold text-[#202321]">
                          {item.product.name}
                        </td>
                        <td className="px-3.5 py-2.5 font-mono text-slate-600">{item.sku}</td>
                        <td className="px-3.5 py-2.5 text-slate-600">{item.variantName}</td>
                        <td className="px-3.5 py-2.5">
                          <span className="font-mono font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-xs">
                            {item.availableQuantity} units
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5">
                          <Link
                            href="/inventory/new"
                            className="text-xs font-semibold text-[#B38B45] hover:underline"
                          >
                            Restock
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Section 2: Returns Awaiting Inspection */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between border-b border-[#EAE4DC] pb-2">
              <h3 className="text-sm font-bold text-[#202321] flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-slate-700" />
                Returns Awaiting Inspection ({pendingReturns.length})
              </h3>
              <Link
                href="/returns"
                className="text-xs font-semibold text-[#B38B45] hover:underline flex items-center gap-1"
              >
                Inspect Returns <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {pendingReturns.length === 0 ? (
              <div className="p-4 bg-emerald-50/60 rounded-xl border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                No customer returns are currently pending quarantine or physical inspection.
              </div>
            ) : (
              <div className="border border-[#EAE4DC] rounded-xl overflow-hidden max-h-52 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF8F5] text-slate-600 uppercase font-semibold border-b border-[#EAE4DC] text-[10px] sticky top-0">
                    <tr>
                      <th className="px-3.5 py-2">Return ID</th>
                      <th className="px-3.5 py-2">Associated Order</th>
                      <th className="px-3.5 py-2">Status</th>
                      <th className="px-3.5 py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE4DC]/60">
                    {pendingReturns.map((ret) => (
                      <tr key={ret.id} className="hover:bg-[#FAF8F5]/80">
                        <td className="px-3.5 py-2.5 font-mono text-slate-600">{ret.id}</td>
                        <td className="px-3.5 py-2.5 font-mono font-semibold text-[#202321]">
                          {ret.order.orderNumber}
                        </td>
                        <td className="px-3.5 py-2.5">
                          <span className="font-medium px-2 py-0.5 rounded bg-slate-200 text-slate-800">
                            {ret.status}
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5">
                          <Link
                            href="/returns"
                            className="text-xs font-semibold text-[#B38B45] hover:underline"
                          >
                            Process
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </ExpandableModal>
    </>
  );
}
