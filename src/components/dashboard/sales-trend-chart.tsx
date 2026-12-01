"use client";

import { useState, useRef } from "react";
import { formatCurrency } from "@/lib/utils";
import { TrendingUp, Lock, Maximize2 } from "lucide-react";
import { ExpandableModal } from "./expandable-modal";
import { cn } from "@/lib/utils";

interface SalesPoint {
  date: string;
  label: string;
  amount: number;
  orderCount: number;
}

interface SalesTrendChartProps {
  data: SalesPoint[];
  canViewFinancials: boolean;
  selectedRange?: string;
  selectedChannel?: string;
  className?: string;
}

export function SalesTrendChart({
  data,
  canViewFinancials,
  selectedRange = "7d",
  selectedChannel = "ALL",
  className,
}: SalesTrendChartProps) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const maximizeBtnRef = useRef<HTMLButtonElement>(null);

  const hasSales = data.length > 0 && data.some((d) => d.amount > 0);
  const maxAmount = hasSales ? Math.max(...data.map((d) => d.amount)) : 1000;
  const axisMax = Math.ceil(maxAmount / 100) * 100 || 1000;
  const totalSalesInPeriod = data.reduce((s, d) => s + d.amount, 0);
  const totalOrdersInPeriod = data.reduce((s, d) => s + d.orderCount, 0);

  // Reusable SVG Chart drawing helper
  const renderSvgChart = (height: number, isModal = false) => {
    const count = data.length;
    const step = count > 1 ? 580 / (count - 1) : 0;
    const points = data.map((d, i) => {
      const x = 10 + i * step;
      const y = height - (d.amount / axisMax) * (height - 24);
      return { x, y };
    });

    let pathStr = `M ${points[0].x},${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      pathStr += ` L ${points[i].x},${points[i].y}`;
    }
    const areaStr = `${pathStr} L ${points[points.length - 1].x},${height} L ${points[0].x},${height} Z`;

    return (
      <div className={cn("relative w-full pt-2", isModal ? "h-72 sm:h-80" : "flex-1 min-h-[160px]")}>
        {/* Y-Axis Markers */}
        <div className="absolute inset-0 pt-2 pb-5 flex flex-col justify-between pointer-events-none text-[10px] text-slate-400 font-mono">
          <div className="flex items-center w-full">
            <span className="w-16 shrink-0 text-right pr-2">
              {formatCurrency(axisMax)}
            </span>
            <div className="flex-1 border-b border-dashed border-[#EAE4DC]" />
          </div>
          <div className="flex items-center w-full">
            <span className="w-16 shrink-0 text-right pr-2">
              {formatCurrency(Math.round(axisMax * 0.66))}
            </span>
            <div className="flex-1 border-b border-dashed border-[#EAE4DC]" />
          </div>
          <div className="flex items-center w-full">
            <span className="w-16 shrink-0 text-right pr-2">
              {formatCurrency(Math.round(axisMax * 0.33))}
            </span>
            <div className="flex-1 border-b border-dashed border-[#EAE4DC]" />
          </div>
          <div className="flex items-center w-full">
            <span className="w-16 shrink-0 text-right pr-2">₹0</span>
            <div className="flex-1 border-b border-[#EAE4DC]" />
          </div>
        </div>

        {/* SVG Curve */}
        <svg
          className="absolute inset-0 w-full h-full pt-2 pb-5 pl-18 pr-2 overflow-visible"
          viewBox={`0 0 600 ${height}`}
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id={`goldGrad-${isModal ? "modal" : "card"}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#B38B45" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#B38B45" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          <path d={areaStr} fill={`url(#goldGrad-${isModal ? "modal" : "card"})`} />
          <path
            d={pathStr}
            fill="none"
            stroke="#B38B45"
            strokeWidth={isModal ? "3" : "2.5"}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {points.map((pt, i) => {
            const isHovered = activeIdx === i;
            return (
              <g
                key={i}
                className="cursor-pointer"
                onMouseEnter={() => setActiveIdx(i)}
                onMouseLeave={() => setActiveIdx(null)}
              >
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? "6" : "4"}
                  className="fill-white stroke-[#B38B45] transition-all"
                  strokeWidth={isHovered ? "3" : "2"}
                />
              </g>
            );
          })}
        </svg>

        {/* Hover Tooltip */}
        {activeIdx !== null && data[activeIdx] && (
          <div
            className="absolute -top-1 bg-[#202321] text-white text-[11px] px-3 py-1.5 rounded-lg shadow-lg pointer-events-none transition-all z-20"
            style={{
              left: `${14 + (activeIdx / Math.max(data.length - 1, 1)) * 72}%`,
            }}
          >
            <span className="font-semibold">{data[activeIdx].label}: </span>
            <span className="text-[#F3EBD8] font-mono">
              {formatCurrency(data[activeIdx].amount)}
            </span>
            <span className="text-slate-400 text-[10px] ml-1">
              ({data[activeIdx].orderCount} orders)
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <div
        className={cn(
          "bg-white rounded-2xl border border-[#EAE4DC] p-4 sm:p-5 shadow-xs flex flex-col justify-between",
          className
        )}
      >
        {/* Card Header */}
        <div className="shrink-0 flex items-center justify-between pb-2.5 border-b border-[#EAE4DC]/60">
          <div>
            <h2 className="text-sm font-bold font-heading text-[#202321] flex items-center gap-2">
              Sales Trend
              <span className="text-[11px] font-normal text-slate-500">
                (₹ Realized Revenue)
              </span>
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Actual daily sales performance across active channels
            </p>
          </div>

          <div className="flex items-center gap-2">
            {hasSales && (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-slate-600 mr-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#B38B45]" />
                Gross Sales (₹)
              </span>
            )}
            <button
              ref={maximizeBtnRef}
              onClick={() => setIsExpanded(true)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-[#202321] hover:bg-[#FAF8F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B38B45] transition-colors"
              title="Expand Sales Trend chart"
              aria-label="Expand Sales Trend chart"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Card Body */}
        {!canViewFinancials ? (
          <div className="flex-1 min-h-0 flex flex-col items-center justify-center text-center p-4 my-auto">
            <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center mb-1.5">
              <Lock className="w-4 h-4" />
            </div>
            <p className="text-xs font-semibold text-[#202321]">Financial Access Restricted</p>
            <p className="text-[11px] text-slate-500 max-w-xs mt-0.5">
              Revenue figures and sales trends are restricted to Owner and Admin staff roles.
            </p>
          </div>
        ) : !hasSales ? (
          <div className="flex-1 min-h-0 flex flex-col items-center justify-center text-center p-6 bg-[#FAF8F5]/60 rounded-xl border border-dashed border-[#EAE4DC] my-auto">
            <div className="w-9 h-9 rounded-full bg-[#F7F2E7] text-[#B38B45] flex items-center justify-center mb-2">
              <TrendingUp className="w-4 h-4" />
            </div>
            <p className="text-xs font-semibold text-[#202321]">
              No sales recorded for this period.
            </p>
            <p className="text-[11px] text-slate-500 max-w-sm mt-1 leading-relaxed">
              Recorded sales from POS Counter or online store will appear here with live daily ₹ trends.
            </p>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col justify-between pt-1">
            {renderSvgChart(180, false)}

            {/* X-Axis Labels */}
            <div className="shrink-0 flex justify-between pl-18 pr-2 pt-2 text-[11px] font-medium text-slate-500">
              {data.map((item, idx) => (
                <span
                  key={idx}
                  className={activeIdx === idx ? "text-[#202321] font-bold" : ""}
                >
                  {item.label}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Expanded Modal Popup */}
      <ExpandableModal
        isOpen={isExpanded}
        onClose={() => setIsExpanded(false)}
        title="Sales Trend & Revenue Performance"
        subtitle={`Live realized revenue (₹) • Range: ${selectedRange.toUpperCase()} • Channel: ${selectedChannel}`}
        triggerRef={maximizeBtnRef}
      >
        <div className="space-y-6">
          {/* Summary Metric Ribbon in Modal */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#EAE4DC]">
              <span className="text-[11px] font-medium text-slate-500">Total Sales in Period</span>
              <p className="text-lg font-bold font-heading text-[#202321] mt-0.5">
                {formatCurrency(totalSalesInPeriod)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#EAE4DC]">
              <span className="text-[11px] font-medium text-slate-500">Orders in Period</span>
              <p className="text-lg font-bold font-heading text-[#202321] mt-0.5">
                {totalOrdersInPeriod} orders
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#EAE4DC] col-span-2 sm:col-span-1">
              <span className="text-[11px] font-medium text-slate-500">Average Order Value (AOV)</span>
              <p className="text-lg font-bold font-heading text-[#202321] mt-0.5">
                {totalOrdersInPeriod > 0
                  ? formatCurrency(Math.round(totalSalesInPeriod / totalOrdersInPeriod))
                  : "₹0"}
              </p>
            </div>
          </div>

          {/* Expanded Chart View */}
          {!hasSales ? (
            <div className="h-64 flex flex-col items-center justify-center text-center p-6 bg-[#FAF8F5]/60 rounded-xl border border-dashed border-[#EAE4DC]">
              <div className="w-10 h-10 rounded-full bg-[#F7F2E7] text-[#B38B45] flex items-center justify-center mb-2">
                <TrendingUp className="w-5 h-5" />
              </div>
              <p className="text-sm font-semibold text-[#202321]">No sales recorded for this period.</p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm">
                Recorded sales from the POS counter or storefront will appear here with live daily ₹ trends.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-600 px-1">
                <span className="font-semibold">Daily Sales Curve</span>
                <span className="text-slate-400">Hover data points to inspect daily figures</span>
              </div>
              {renderSvgChart(240, true)}
              <div className="flex justify-between pl-18 pr-2 pt-1 text-xs font-medium text-slate-500">
                {data.map((item, idx) => (
                  <span
                    key={idx}
                    className={activeIdx === idx ? "text-[#202321] font-bold" : ""}
                  >
                    {item.label}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Daily Breakdown Table */}
          {hasSales && (
            <div className="border border-[#EAE4DC] rounded-xl overflow-hidden mt-4">
              <div className="px-4 py-2 bg-[#FAF8F5] border-b border-[#EAE4DC] text-xs font-semibold text-[#202321]">
                Daily Performance Breakdown
              </div>
              <div className="max-h-48 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF8F5]/50 text-slate-500 border-b border-[#EAE4DC]/60 uppercase text-[10px]">
                    <tr>
                      <th className="px-4 py-2">Date</th>
                      <th className="px-4 py-2">Orders</th>
                      <th className="px-4 py-2">Gross Sales</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE4DC]/50">
                    {data.map((item, idx) => (
                      <tr key={idx} className="hover:bg-[#FAF8F5]/50 transition-colors">
                        <td className="px-4 py-2 font-medium text-[#202321]">{item.label} ({item.date})</td>
                        <td className="px-4 py-2 text-slate-600">{item.orderCount}</td>
                        <td className="px-4 py-2 font-bold font-mono text-[#202321]">
                          {formatCurrency(item.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </ExpandableModal>
    </>
  );
}
