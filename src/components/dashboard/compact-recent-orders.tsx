"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { formatCurrency } from "@/lib/utils";
import { StatusBadge } from "@/components/shared/status-badge";
import { ArrowRight, ShoppingBag, Maximize2 } from "lucide-react";
import { ExpandableModal } from "./expandable-modal";
import { cn } from "@/lib/utils";

interface RecentOrderItem {
  id: string;
  orderNumber: string;
  channel: any;
  amountDue: number;
  status: any;
  createdAt: string | Date;
  customer: {
    fullName: string;
    phone: string;
  };
  items: Array<{
    id: string;
    quantity: number;
  }>;
}

interface CompactRecentOrdersProps {
  orders: RecentOrderItem[];
  className?: string;
}

export function CompactRecentOrders({ orders, className }: CompactRecentOrdersProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const maximizeBtnRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <div
        className={cn(
          "bg-white rounded-2xl border border-[#EAE4DC] p-3.5 sm:p-4 shadow-xs flex flex-col justify-between",
          className
        )}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between pb-2 border-b border-[#EAE4DC]/60">
          <div>
            <h2 className="text-sm font-bold font-heading text-[#202321]">
              Recent Orders
            </h2>
            <p className="text-[10px] text-slate-500 mt-0.5">
              Latest transactions across sales channels
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/orders"
              className="text-xs font-semibold text-[#B38B45] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              View All <ArrowRight className="w-3 h-3" />
            </Link>
            <button
              ref={maximizeBtnRef}
              onClick={() => setIsExpanded(true)}
              className="p-1 rounded-lg text-slate-400 hover:text-[#202321] hover:bg-[#FAF8F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B38B45] transition-colors"
              title="Expand Recent Orders"
              aria-label="Expand Recent Orders"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Orders Table or Compact Centered Empty State */}
        <div className="flex-1 min-h-0 flex flex-col justify-center py-1">
          {orders.length === 0 ? (
            <div className="flex-1 min-h-0 flex flex-col items-center justify-center text-center p-3 my-auto">
              <div className="w-7 h-7 rounded-full bg-[#FAF8F5] text-slate-400 flex items-center justify-center mb-1 border border-[#EAE4DC]">
                <ShoppingBag className="w-3.5 h-3.5" />
              </div>
              <p className="text-xs font-semibold text-[#202321]">No orders recorded yet.</p>
              <p className="text-[10px] text-slate-500 max-w-xs mt-0.5">
                New sales from POS or online store will populate here.
              </p>
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF8F5] text-slate-500 uppercase font-medium border-b border-[#EAE4DC]/60 text-[9px] sticky top-0 z-10">
                  <tr>
                    <th className="px-2 py-1">Order</th>
                    <th className="px-2 py-1">Customer</th>
                    <th className="px-2 py-1">Channel</th>
                    <th className="px-2 py-1">Amount</th>
                    <th className="px-2 py-1">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE4DC]/60">
                  {orders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#FAF8F5]/80 transition-colors">
                      <td className="px-2 py-1.5 font-semibold font-mono text-[#202321]">
                        <Link href={`/orders/${order.id}`} className="hover:underline">
                          {order.orderNumber}
                        </Link>
                      </td>
                      <td className="px-2 py-1.5">
                        <p className="font-medium text-[#202321] truncate max-w-[90px]">
                          {order.customer.fullName}
                        </p>
                      </td>
                      <td className="px-2 py-1.5">
                        <StatusBadge status={order.channel} type="channel" />
                      </td>
                      <td className="px-2 py-1.5 font-semibold font-mono text-[#202321]">
                        {formatCurrency(Number(order.amountDue))}
                      </td>
                      <td className="px-2 py-1.5">
                        <StatusBadge status={order.status} type="order" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Expanded Modal Popup */}
      <ExpandableModal
        isOpen={isExpanded}
        onClose={() => setIsExpanded(false)}
        title="Recent Multi-Channel Orders"
        subtitle={`Viewing live orders feed • ${orders.length} total recorded orders`}
        triggerRef={maximizeBtnRef}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs pb-1">
            <span className="text-slate-500">
              Showing all recent customer orders across POS counter, D2C, and WhatsApp.
            </span>
            <Link
              href="/orders"
              className="text-xs font-semibold text-[#B38B45] hover:underline flex items-center gap-1"
            >
              Go to Full Orders Management <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {orders.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-center bg-[#FAF8F5]/60 rounded-xl border border-dashed border-[#EAE4DC]">
              <div className="w-10 h-10 rounded-full bg-[#FAF8F5] text-slate-400 flex items-center justify-center mb-2 border border-[#EAE4DC]">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <p className="text-sm font-semibold text-[#202321]">No orders recorded yet.</p>
              <p className="text-xs text-slate-500 max-w-sm mt-0.5">
                New sales processed at the POS counter or through the digital catalog will appear here immediately.
              </p>
            </div>
          ) : (
            <div className="border border-[#EAE4DC] rounded-xl overflow-hidden max-h-[60vh] overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF8F5] text-slate-600 uppercase font-semibold border-b border-[#EAE4DC] text-[10px] sticky top-0 z-10">
                  <tr>
                    <th className="px-3.5 py-2.5">Order</th>
                    <th className="px-3.5 py-2.5">Customer</th>
                    <th className="px-3.5 py-2.5">Channel</th>
                    <th className="px-3.5 py-2.5">Units</th>
                    <th className="px-3.5 py-2.5">Amount</th>
                    <th className="px-3.5 py-2.5">Status</th>
                    <th className="px-3.5 py-2.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE4DC]/60">
                  {orders.map((order) => {
                    const totalUnits = order.items.reduce((s, i) => s + i.quantity, 0);

                    return (
                      <tr key={order.id} className="hover:bg-[#FAF8F5]/80 transition-colors">
                        <td className="px-3.5 py-3 font-semibold font-mono text-[#202321]">
                          <Link href={`/orders/${order.id}`} className="hover:underline">
                            {order.orderNumber}
                          </Link>
                        </td>
                        <td className="px-3.5 py-3">
                          <p className="font-semibold text-[#202321]">{order.customer.fullName}</p>
                          <p className="text-[11px] text-slate-500">{order.customer.phone}</p>
                        </td>
                        <td className="px-3.5 py-3">
                          <StatusBadge status={order.channel} type="channel" />
                        </td>
                        <td className="px-3.5 py-3 text-slate-600">
                          {totalUnits} unit{totalUnits === 1 ? "" : "s"}
                        </td>
                        <td className="px-3.5 py-3 font-bold font-mono text-[#202321]">
                          {formatCurrency(Number(order.amountDue))}
                        </td>
                        <td className="px-3.5 py-3">
                          <StatusBadge status={order.status} type="order" />
                        </td>
                        <td className="px-3.5 py-3 text-slate-500 whitespace-nowrap">
                          {new Date(order.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </ExpandableModal>
    </>
  );
}
