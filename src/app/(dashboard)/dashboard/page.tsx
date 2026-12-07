import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";
import Link from "next/link";
import {
  CreditCard,
  ShoppingBag,
  TrendingUp,
  AlertTriangle,
  Store,
  Barcode,
  Lock,
} from "lucide-react";
import { calculateRealizedProfit } from "@/services/profitability.service";
import { OrderStatus, OrderChannel } from "@prisma/client";
import { ACTIVE_MASTER_VARIANT_WHERE } from "@/lib/pim/catalog-scope";
import { auth } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { SalesTrendChart } from "@/components/dashboard/sales-trend-chart";
import { CompactRecentOrders } from "@/components/dashboard/compact-recent-orders";
import { NeedsAttentionPanel } from "@/components/dashboard/needs-attention-panel";
import { DashboardFilterBar } from "@/components/dashboard/dashboard-filter-bar";
import { getInstagramAccountMetrics } from "@/services/instagram.service";
import { InstagramSyncCard } from "@/components/dashboard/instagram-sync-card";

export const dynamic = "force-dynamic";

interface DashboardPageProps {
  searchParams?: Promise<{
    range?: string;
    channel?: string;
  }>;
}

export default async function DashboardOverviewPage(props: DashboardPageProps) {
  const searchParams = await props.searchParams;
  const range = searchParams?.range || "7d";
  const channelParam = searchParams?.channel || "ALL";

  const session = await auth();
  const userRole = (session?.user as { role?: string })?.role || "STAFF";
  const canViewFinancials = hasPermission(userRole as any, PERMISSIONS.REPORTS_VIEW);

  // Compute Date Bounds
  const now = new Date();
  let startDate: Date | undefined;
  if (range === "7d") {
    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else if (range === "30d") {
    startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  } else if (range === "month") {
    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
  }

  const channelFilter =
    channelParam !== "ALL" && Object.values(OrderChannel).includes(channelParam as OrderChannel)
      ? (channelParam as OrderChannel)
      : undefined;

  // Parallel Database & External API Queries
  const [
    realizedProfit,
    ordersToPackCount,
    lowStockCount,
    recentOrders,
    lowStockItems,
    pendingReturns,
    periodOrders,
    instagramMetrics,
  ] = await Promise.all([
    // 1. Realized Profit & Revenue (strictly physical fulfillment)
    canViewFinancials
      ? calculateRealizedProfit(startDate, now, channelFilter).catch(() => ({
          realizedNetRevenue: 0,
          effectiveCogs: 0,
          realizedContributionProfit: 0,
          orderCount: 0,
          grossSales: 0,
          discounts: 0,
          shippingPaid: 0,
          refundsIssued: 0,
          cogsDispatched: 0,
          cogsRestocked: 0,
          marketplaceFees: 0,
          shippingFreight: 0,
          packagingCosts: 0,
          directExpenses: 0,
        }))
      : Promise.resolve({
          realizedNetRevenue: 0,
          effectiveCogs: 0,
          realizedContributionProfit: 0,
          orderCount: 0,
          grossSales: 0,
          discounts: 0,
          shippingPaid: 0,
          refundsIssued: 0,
          cogsDispatched: 0,
          cogsRestocked: 0,
          marketplaceFees: 0,
          shippingFreight: 0,
          packagingCosts: 0,
          directExpenses: 0,
        }),

    // 2. Orders to pack (CONFIRMED status)
    prisma.order
      .count({
        where: {
          status: OrderStatus.CONFIRMED,
          ...(channelFilter ? { channel: channelFilter } : {}),
        },
      })
      .catch(() => 0),

    // 3. Low stock variants count (<= 5)
    prisma.productVariant
      .count({
        where: { ...ACTIVE_MASTER_VARIANT_WHERE, availableQuantity: { lte: 5 } },
      })
      .catch(() => 0),

    // 4. Recent orders (compact view)
    prisma.order
      .findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        include: {
          customer: { select: { fullName: true, phone: true } },
          items: { select: { id: true, quantity: true } },
        },
      })
      .catch(() => []),

    // 5. Low-stock variants list for Needs Attention
    prisma.productVariant
      .findMany({
        where: { ...ACTIVE_MASTER_VARIANT_WHERE, availableQuantity: { lte: 5 } },
        include: { product: { select: { id: true, name: true } } },
        orderBy: { availableQuantity: "asc" },
        take: 4,
      })
      .catch(() => []),

    // 6. Returns awaiting inspection
    prisma.return
      .findMany({
        where: { status: { in: ["REQUESTED", "RECEIVED"] } },
        include: { order: { select: { id: true, orderNumber: true } } },
        take: 3,
      })
      .catch(() => []),

    // 7. Period orders for actual Sales Trend chart
    prisma.order
      .findMany({
        where: {
          createdAt: {
            gte: startDate || new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
            lte: now,
          },
          status: { not: OrderStatus.CANCELLED },
          ...(channelFilter ? { channel: channelFilter } : {}),
        },
        select: {
          createdAt: true,
          totalAmount: true,
        },
      })
      .catch(() => []),

    // 8. Live Instagram Metrics from Meta Graph API v21.0
    getInstagramAccountMetrics().catch(() => ({
      isConnected: false,
      status: "ERROR" as const,
      error: "Could not fetch Instagram account metrics.",
    })),
  ]);

  // Plain object serialization to avoid Next.js Decimal RSC boundary errors
  const serializedRecentOrders = recentOrders.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    channel: o.channel,
    amountDue: Number(o.amountDue || 0),
    status: o.status,
    createdAt: o.createdAt,
    customer: o.customer,
    items: o.items,
  }));

  // Build daily sales data points
  const daysCount = range === "30d" ? 30 : 7;
  const chartPoints: Array<{ date: string; label: string; amount: number; orderCount: number }> = [];

  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-IN", {
      weekday: daysCount <= 7 ? "short" : undefined,
      day: "numeric",
      month: daysCount > 7 ? "short" : undefined,
    });

    const matches = periodOrders.filter(
      (o) => new Date(o.createdAt).toISOString().slice(0, 10) === dateStr
    );
    const dayAmount = matches.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

    chartPoints.push({
      date: dateStr,
      label,
      amount: dayAmount,
      orderCount: matches.length,
    });
  }

  return (
    <div className="flex-1 flex flex-col space-y-4 min-h-0 pb-6 sm:pb-2">
      {/* ========================================================
          1. HEADER: Title, Subtitle, Filters & Quick Actions
          ======================================================== */}
      <div className="shrink-0 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 pb-1 border-b border-[#EAE4DC]/60">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#202321] font-heading">
            Business Overview
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Toyque Retail &amp; Operations Hub
          </p>
        </div>

        {/* Right: Shared Filters & Quick Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Shared Filters */}
          <DashboardFilterBar
            currentRange={range}
            currentChannel={channelParam}
          />

          {/* Compact Quick Actions */}
          <div className="flex items-center gap-1.5 border-l border-[#EAE4DC] pl-2 ml-1">
            <Link
              href="/pos"
              className="px-3 py-1.5 text-xs font-medium rounded-xl bg-[#202321] hover:bg-slate-800 text-white transition-colors flex items-center gap-1.5 shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B38B45]"
            >
              <Store className="w-3.5 h-3.5 text-[#B38B45]" /> POS Counter
            </Link>
            <Link
              href="/scan-to-pack"
              className="px-3 py-1.5 text-xs font-medium rounded-xl bg-white hover:bg-[#FAF8F5] text-[#202321] border border-[#EAE4DC] transition-colors flex items-center gap-1.5 shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B38B45]"
            >
              <Barcode className="w-3.5 h-3.5 text-slate-600" /> Scan to Pack
            </Link>
          </div>
        </div>
      </div>

      {/* ========================================================
          2. FOUR COMPACT SUMMARY CARDS (Top)
          ======================================================== */}
      <div className="shrink-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* CARD 1: Net Revenue */}
        <div className="bg-white rounded-2xl border border-[#EAE4DC] p-3 sm:p-3.5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-medium text-slate-600">Realized Net Revenue</span>
            <div className="w-6 h-6 rounded-lg bg-[#FAF8F5] border border-[#EAE4DC] flex items-center justify-center text-[#B38B45]">
              <CreditCard className="w-3 h-3" />
            </div>
          </div>
          <div className="mt-1">
            {canViewFinancials ? (
              <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#202321]">
                {formatCurrency(realizedProfit.realizedNetRevenue)}
              </h2>
            ) : (
              <div className="flex items-center gap-1 text-slate-400 text-xs font-semibold">
                <Lock className="w-3 h-3" /> Restricted
              </div>
            )}
            <p className="text-[10px] text-slate-500 mt-0.5">
              {realizedProfit.orderCount > 0
                ? `From ${realizedProfit.orderCount} fulfilled order(s)`
                : "₹0 confirmed (0 orders dispatched yet)"}
            </p>
          </div>
        </div>

        {/* CARD 2: Estimated Contribution Profit */}
        <div className="bg-white rounded-2xl border border-[#EAE4DC] p-3 sm:p-3.5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-medium text-slate-600">Estimated Contribution Profit</span>
            <div className="w-6 h-6 rounded-lg bg-[#FAF8F5] border border-[#EAE4DC] flex items-center justify-center text-emerald-700">
              <TrendingUp className="w-3 h-3" />
            </div>
          </div>
          <div className="mt-1">
            {canViewFinancials ? (
              <h2 className="text-xl sm:text-2xl font-bold font-heading text-emerald-800">
                {formatCurrency(realizedProfit.realizedContributionProfit)}
              </h2>
            ) : (
              <div className="flex items-center gap-1 text-slate-400 text-xs font-semibold">
                <Lock className="w-3 h-3" /> Restricted
              </div>
            )}
            <p className="text-[10px] text-slate-500 mt-0.5">
              After COGS &amp; fulfillment expenses
            </p>
          </div>
        </div>

        {/* CARD 3: Orders to Pack */}
        <div className="bg-white rounded-2xl border border-[#EAE4DC] p-3 sm:p-3.5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-medium text-slate-600">Orders to Pack</span>
            <div className="w-6 h-6 rounded-lg bg-[#FAF8F5] border border-[#EAE4DC] flex items-center justify-center text-amber-700">
              <ShoppingBag className="w-3 h-3" />
            </div>
          </div>
          <div className="mt-1">
            <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#202321]">
              {ordersToPackCount}
            </h2>
            <p className="text-[10px] text-slate-500 mt-0.5">
              {ordersToPackCount === 0 ? "All packing queues clear" : "Awaiting scan-to-pack verification"}
            </p>
          </div>
        </div>

        {/* CARD 4: Low-Stock Variants */}
        <div className="bg-white rounded-2xl border border-[#EAE4DC] p-3 sm:p-3.5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span className="font-medium text-slate-600">Low-Stock Variants</span>
            <div className="w-6 h-6 rounded-lg bg-[#FAF8F5] border border-[#EAE4DC] flex items-center justify-center text-rose-700">
              <AlertTriangle className="w-3 h-3" />
            </div>
          </div>
          <div className="mt-1">
            <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#202321]">
              {lowStockCount}
            </h2>
            <p className="text-[10px] text-slate-500 mt-0.5">
              {lowStockCount === 0 ? "All catalog items safely stocked" : "SKUs with ≤ 5 units remaining"}
            </p>
          </div>
        </div>
      </div>

      {/* ========================================================
          3. MAIN SECTION:
             - Left (~65% width):
                 1) Sales Trend Chart
                 2) Instagram Live Sync & Community Reach
             - Right (~35% width):
                 1) Compact Recent Orders
                 2) Needs Attention Panel
          ======================================================== */}
      <div className="flex flex-col lg:flex-row gap-4 items-start">
        {/* Left Column: ~65% width */}
        <div className="w-full lg:w-[65%] flex flex-col gap-4">
          {/* 1. Sales Trend Chart */}
          <SalesTrendChart
            data={chartPoints}
            canViewFinancials={canViewFinancials}
            selectedRange={range}
            selectedChannel={channelParam}
            className="w-full"
          />

          {/* 2. Official Meta Instagram Live Integration */}
          <InstagramSyncCard
            initialData={instagramMetrics}
            className="w-full"
          />
        </div>

        {/* Right Column: ~35% width */}
        <div className="w-full lg:w-[35%] flex flex-col gap-4">
          {/* 1. Recent Orders */}
          <CompactRecentOrders
            orders={serializedRecentOrders as any}
            className="w-full"
          />

          {/* 2. Needs Attention */}
          <NeedsAttentionPanel
            lowStockItems={lowStockItems as any}
            pendingReturns={pendingReturns as any}
            className="w-full"
          />
        </div>
      </div>
    </div>
  );
}
