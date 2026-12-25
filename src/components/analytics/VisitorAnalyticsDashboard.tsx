"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Users,
  Eye,
  Clock,
  Search,
  TrendingUp,
  Globe,
  Smartphone,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  ShoppingCart,
  Sparkles,
  Activity,
  MousePointerClick,
} from "lucide-react";
import type { AnalyticsOverviewData, AnalyticsRangeKey } from "@/services/analytics.service";

interface VisitorAnalyticsDashboardProps {
  data: AnalyticsOverviewData;
}

const CHART_COLORS = ["#B38B45", "#1E2251", "#10B981", "#F59E0B", "#6366F1", "#EC4899", "#64748B"];

const RANGE_OPTIONS: Array<{ key: AnalyticsRangeKey; label: string }> = [
  { key: "7d", label: "7 Days" },
  { key: "14d", label: "14 Days" },
  { key: "30d", label: "30 Days" },
  { key: "90d", label: "90 Days" },
];

type TabKey = "overview" | "pages" | "search" | "visitors" | "seo";

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return "0s";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export function VisitorAnalyticsDashboard({ data }: VisitorAnalyticsDashboardProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const { summary, seoHealth } = data;

  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: "overview", label: "Overview" },
    { key: "pages", label: "Pages & Products" },
    { key: "search", label: "Search & Keywords" },
    { key: "visitors", label: "Recent Visitors" },
    { key: "seo", label: `SEO Health (${seoHealth.scorePercent}%)` },
  ];

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header + Date Range Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#202321] font-heading flex items-center gap-2.5">
            <Activity className="w-6 h-6 text-[#B38B45]" />
            Visitor Analytics &amp; SEO Insights
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            First-party storefront tracking — visitors, search keywords, page visits, and catalog SEO health.
          </p>
        </div>

        <div className="inline-flex items-center bg-white border border-[#EAE4DC] rounded-xl p-1 shadow-2xs self-start">
          {RANGE_OPTIONS.map((opt) => (
            <Link
              key={opt.key}
              href={`/analytics?range=${opt.key}`}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                data.range === opt.key
                  ? "bg-[#202321] text-white"
                  : "text-slate-600 hover:bg-[#FAF6F0] hover:text-[#202321]"
              }`}
            >
              {opt.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Migration Notice (only shown if analytics tables haven't been created yet) */}
      {!data.tableReady && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 space-y-1">
            <p className="font-semibold">Analytics database migration pending</p>
            <p>
              Run <code className="px-1.5 py-0.5 bg-amber-100 rounded font-mono">npx prisma migrate deploy</code>{" "}
              (or <code className="px-1.5 py-0.5 bg-amber-100 rounded font-mono">npx prisma db push</code>) against your database to activate live visitor &amp; search tracking. Your SEO Health audit below is already live!
            </p>
          </div>
        </div>
      )}

      {/* Top KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KpiCard
          title="Unique Visitors"
          value={summary.uniqueVisitors.toLocaleString("en-IN")}
          subtitle={`${summary.totalSessions.toLocaleString("en-IN")} total sessions`}
          icon={Users}
        />
        <KpiCard
          title="Total Page Views"
          value={summary.totalPageViews.toLocaleString("en-IN")}
          subtitle={`${summary.productViews.toLocaleString("en-IN")} product views`}
          icon={Eye}
        />
        <KpiCard
          title="Avg. Time & Bounce"
          value={formatDuration(summary.avgSessionSeconds)}
          subtitle={`${summary.bounceRate}% bounce rate`}
          icon={Clock}
        />
        <KpiCard
          title="Search & Intent"
          value={summary.totalSearches.toLocaleString("en-IN")}
          subtitle={`${summary.organicSharePercent}% organic • ${summary.addToCarts} add-to-cart`}
          icon={Search}
        />
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-[#EAE4DC]">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 text-xs font-semibold rounded-t-xl whitespace-nowrap transition-colors border-b-2 ${
              activeTab === tab.key
                ? "border-[#B38B45] text-[#B38B45] bg-white"
                : "border-transparent text-slate-600 hover:text-[#202321] hover:bg-white/60"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* Trend Chart */}
          <div className="bg-white rounded-2xl border border-[#EAE4DC] p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-bold text-[#202321]">Visitors &amp; Page Views Trend</h2>
                <p className="text-xs text-slate-500">Daily storefront activity over the last {data.days} days</p>
              </div>
              <TrendingUp className="w-4 h-4 text-[#B38B45]" />
            </div>
            {data.dailyTrend.length === 0 ? (
              <EmptyPanel message="No visitor data recorded in this period yet." />
            ) : (
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.dailyTrend}>
                    <defs>
                      <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#B38B45" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#B38B45" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorVisitors" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#1E2251" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#1E2251" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EAE4DC" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748B" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748B" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#fff",
                        border: "1px solid #EAE4DC",
                        borderRadius: "12px",
                        fontSize: "12px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="pageViews"
                      name="Page Views"
                      stroke="#B38B45"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#colorViews)"
                    />
                    <Area
                      type="monotone"
                      dataKey="visitors"
                      name="Unique Visitors"
                      stroke="#1E2251"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#colorVisitors)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Traffic Sources + Devices */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-[#EAE4DC] p-5 shadow-2xs">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-[#202321] flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#B38B45]" />
                  Traffic Sources
                </h2>
                <span className="text-[11px] text-slate-400">How people find Toyque</span>
              </div>
              {data.trafficSources.length === 0 ? (
                <EmptyPanel message="Traffic sources appear as soon as visitors arrive." />
              ) : (
                <div className="space-y-3">
                  <div className="h-[190px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.trafficSources} layout="vertical" margin={{ left: 16 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#EAE4DC" horizontal={false} />
                        <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#64748B" }} />
                        <YAxis
                          type="category"
                          dataKey="label"
                          width={120}
                          tick={{ fontSize: 11, fill: "#202321" }}
                        />
                        <Tooltip />
                        <Bar dataKey="sessions" name="Sessions" fill="#B38B45" radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="divide-y divide-[#EAE4DC]/70 text-xs">
                    {data.trafficSources.map((src) => (
                      <div key={src.source} className="flex items-center justify-between py-2">
                        <span className="font-medium text-[#202321]">{src.label}</span>
                        <div className="flex items-center gap-3 text-slate-600">
                          <span>{src.visitors} visitors</span>
                          <span className="font-semibold text-[#B38B45] w-10 text-right">
                            {src.share}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-[#EAE4DC] p-5 shadow-2xs">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-[#202321] flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-[#B38B45]" />
                  Devices &amp; Browsers
                </h2>
                <span className="text-[11px] text-slate-400">Mobile-first India split</span>
              </div>
              {data.devices.length === 0 ? (
                <EmptyPanel message="No device metrics recorded yet." />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  <div className="h-[190px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data.devices}
                          dataKey="sessions"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={75}
                          paddingAngle={3}
                        >
                          {data.devices.map((_, idx) => (
                            <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-3 text-xs">
                    <div className="space-y-1.5">
                      <p className="font-semibold text-slate-500 uppercase tracking-wider text-[10px]">
                        Devices
                      </p>
                      {data.devices.map((d, idx) => (
                        <div key={d.name} className="flex items-center justify-between">
                          <span className="flex items-center gap-2 text-[#202321]">
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                            />
                            {d.name}
                          </span>
                          <span className="font-semibold">
                            {d.sessions} ({d.share}%)
                          </span>
                        </div>
                      ))}
                    </div>
                    {data.browsers.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-[#EAE4DC]">
                        <p className="font-semibold text-slate-500 uppercase tracking-wider text-[10px]">
                          Top Browsers
                        </p>
                        {data.browsers.map((b) => (
                          <div key={b.name} className="flex items-center justify-between text-slate-600">
                            <span>{b.name}</span>
                            <span className="font-medium">{b.sessions}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PAGES & PRODUCTS */}
      {activeTab === "pages" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-[#EAE4DC] p-5 shadow-2xs">
            <h2 className="text-sm font-bold text-[#202321] mb-3 flex items-center gap-2">
              <MousePointerClick className="w-4 h-4 text-[#B38B45]" />
              Most Visited Pages
            </h2>
            {data.topPages.length === 0 ? (
              <EmptyPanel message="No page views recorded yet." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#EAE4DC] text-slate-500 text-left">
                      <th className="py-2 font-semibold">Page Path</th>
                      <th className="py-2 font-semibold text-right">Views</th>
                      <th className="py-2 font-semibold text-right">Visitors</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE4DC]/60">
                    {data.topPages.map((p) => (
                      <tr key={p.path} className="hover:bg-[#FAF8F5]">
                        <td className="py-2.5 pr-2 font-mono text-[11px] text-[#202321] max-w-[260px] truncate">
                          {p.path}
                        </td>
                        <td className="py-2.5 text-right font-semibold">{p.views}</td>
                        <td className="py-2.5 text-right text-slate-500">{p.uniqueVisitors}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-[#EAE4DC] p-5 shadow-2xs">
            <h2 className="text-sm font-bold text-[#202321] mb-3 flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-[#B38B45]" />
              Most Viewed Products
            </h2>
            {data.topProducts.length === 0 ? (
              <EmptyPanel message="Product view metrics appear as visitors browse product pages." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#EAE4DC] text-slate-500 text-left">
                      <th className="py-2 font-semibold">Product</th>
                      <th className="py-2 font-semibold text-right">Views</th>
                      <th className="py-2 font-semibold text-right">Cart Adds</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE4DC]/60">
                    {data.topProducts.map((p) => (
                      <tr key={p.productId} className="hover:bg-[#FAF8F5]">
                        <td className="py-2.5 pr-2">
                          <Link
                            href={`/product/${p.productId}`}
                            target="_blank"
                            className="text-[#202321] hover:text-[#B38B45] font-medium flex items-center gap-1 max-w-[240px] truncate"
                          >
                            <span className="truncate">{p.productName}</span>
                            <ExternalLink className="w-3 h-3 shrink-0 opacity-50" />
                          </Link>
                        </td>
                        <td className="py-2.5 text-right font-semibold">{p.views}</td>
                        <td className="py-2.5 text-right text-emerald-700 font-semibold">
                          {p.addToCarts}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-[#EAE4DC] p-5 shadow-2xs lg:col-span-2">
            <h2 className="text-sm font-bold text-[#202321] mb-3">Top Entry / Landing Pages</h2>
            {data.topLandingPages.length === 0 ? (
              <EmptyPanel message="No landing page data yet." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#EAE4DC] text-slate-500 text-left">
                      <th className="py-2 font-semibold">Landing Page</th>
                      <th className="py-2 font-semibold text-right">Sessions</th>
                      <th className="py-2 font-semibold text-right">Bounce Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE4DC]/60">
                    {data.topLandingPages.map((lp) => (
                      <tr key={lp.path} className="hover:bg-[#FAF8F5]">
                        <td className="py-2.5 font-mono text-[11px] text-[#202321]">{lp.path}</td>
                        <td className="py-2.5 text-right font-semibold">{lp.sessions}</td>
                        <td className="py-2.5 text-right text-slate-600">{lp.bounceRate}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SEARCH & KEYWORDS */}
      {activeTab === "search" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-[#EAE4DC] p-5 shadow-2xs">
            <h2 className="text-sm font-bold text-[#202321] mb-1 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#B38B45]" />
              Search Keywords Bringing Visitors
            </h2>
            <p className="text-[11px] text-slate-500 mb-3">
              Captured from search engine referrers &amp; campaign <code className="font-mono">utm_term</code> parameters.
              Note: Google masks most organic keywords — connect Google Search Console for full query impressions.
            </p>
            {data.acquisitionKeywords.length === 0 ? (
              <EmptyPanel message="No referrer or UTM search keywords captured yet." />
            ) : (
              <div className="divide-y divide-[#EAE4DC]/60 text-xs">
                {data.acquisitionKeywords.map((kw, idx) => (
                  <div key={`${kw.keyword}-${idx}`} className="py-2.5 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-[#202321]">&ldquo;{kw.keyword}&rdquo;</p>
                      <p className="text-[10px] text-slate-500">{kw.source}</p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F7F2E7] text-[#B38B45] font-semibold">
                      {kw.count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-[#EAE4DC] p-5 shadow-2xs">
            <h2 className="text-sm font-bold text-[#202321] mb-1 flex items-center gap-2">
              <Search className="w-4 h-4 text-[#B38B45]" />
              Top On-Site Product Searches
            </h2>
            <p className="text-[11px] text-slate-500 mb-3">
              Exact phrases shoppers typed into the search bar and <code className="font-mono">/shop</code> filters.
            </p>
            {data.onsiteSearches.length === 0 ? (
              <EmptyPanel message="No on-site product searches recorded yet." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#EAE4DC] text-slate-500 text-left">
                      <th className="py-2 font-semibold">Search Term</th>
                      <th className="py-2 font-semibold text-right">Searches</th>
                      <th className="py-2 font-semibold text-right">Avg Results</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE4DC]/60">
                    {data.onsiteSearches.map((s) => (
                      <tr key={s.query} className="hover:bg-[#FAF8F5]">
                        <td className="py-2.5 font-medium text-[#202321]">&ldquo;{s.query}&rdquo;</td>
                        <td className="py-2.5 text-right font-semibold">{s.count}</td>
                        <td className="py-2.5 text-right text-slate-600">
                          {s.avgResults !== null ? s.avgResults : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-[#EAE4DC] p-5 shadow-2xs lg:col-span-2">
            <h2 className="text-sm font-bold text-[#202321] mb-1 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              Zero-Result Searches (Catalog Opportunities)
            </h2>
            <p className="text-[11px] text-slate-500 mb-3">
              Shoppers searched for these toys or accessories and found nothing — great hints for new inventory or SEO keywords.
            </p>
            {data.zeroResultQueries.length === 0 ? (
              <EmptyPanel message="No zero-result searches in this period." />
            ) : (
              <div className="flex flex-wrap gap-2">
                {data.zeroResultQueries.map((z) => (
                  <span
                    key={z.query}
                    className="px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium"
                  >
                    {z.query} <span className="font-bold">({z.count})</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: RECENT VISITORS */}
      {activeTab === "visitors" && (
        <div className="bg-white rounded-2xl border border-[#EAE4DC] p-5 shadow-2xs">
          <h2 className="text-sm font-bold text-[#202321] mb-3">Recent Visitor Sessions</h2>
          {data.recentSessions.length === 0 ? (
            <EmptyPanel message="No visitor sessions recorded yet." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#EAE4DC] text-slate-500 text-left">
                    <th className="py-2 font-semibold">Time</th>
                    <th className="py-2 font-semibold">Source / Keyword</th>
                    <th className="py-2 font-semibold">Landing Page</th>
                    <th className="py-2 font-semibold">Device</th>
                    <th className="py-2 font-semibold text-right">Pages</th>
                    <th className="py-2 font-semibold text-right">Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE4DC]/60">
                  {data.recentSessions.map((s) => (
                    <tr key={s.sessionId} className="hover:bg-[#FAF8F5]">
                      <td className="py-2.5 pr-3 whitespace-nowrap text-slate-500">
                        {new Date(s.startedAt).toLocaleString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className="font-semibold text-[#202321]">{s.source}</span>
                        {s.searchKeyword && (
                          <div className="text-[10px] text-[#B38B45]">
                            &ldquo;{s.searchKeyword}&rdquo;
                          </div>
                        )}
                        {!s.searchKeyword && s.referrerHost && (
                          <div className="text-[10px] text-slate-400">{s.referrerHost}</div>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-[11px] max-w-[220px] truncate">
                        {s.landingPath}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600">
                        {s.deviceType} • {s.browser || "Browser"}
                      </td>
                      <td className="py-2.5 text-right font-semibold">{s.pageCount}</td>
                      <td className="py-2.5 text-right text-slate-600">
                        {formatDuration(s.durationSeconds)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: SEO HEALTH */}
      {activeTab === "seo" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-[#EAE4DC] p-5 shadow-2xs">
              <p className="text-xs font-semibold text-slate-500 uppercase">Catalog SEO Score</p>
              <p className="text-4xl font-bold text-[#202321] font-heading mt-2">
                {seoHealth.scorePercent}%
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Across {seoHealth.totalActiveProducts} active products &amp; {seoHealth.totalCategories} categories
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#EAE4DC] p-5 shadow-2xs md:col-span-2 space-y-2.5">
              <p className="text-xs font-semibold text-slate-500 uppercase">
                Technical SEO &amp; Search Engine Verification
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <StatusPill ok label="Dynamic Sitemap (/sitemap.xml)" />
                <StatusPill ok label="Crawl Rules (robots.txt)" />
                <StatusPill ok label="JSON-LD Product / FAQ / Breadcrumb" />
                <StatusPill ok label="India en_IN OpenGraph & Canonical" />
                <StatusPill
                  ok={seoHealth.ga4Configured}
                  label="Google Tag & GA4 (G-XZB3771G38)"
                />
                <StatusPill
                  ok={seoHealth.gscConfigured}
                  label={
                    seoHealth.gscConfigured
                      ? "Google Search Console Verified"
                      : "Set NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION"
                  }
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#EAE4DC] p-5 shadow-2xs">
            <h2 className="text-sm font-bold text-[#202321] mb-3">Catalog Metadata Checklist</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <AuditItem
                label="Missing Product Descriptions"
                count={seoHealth.missingDescription}
                total={seoHealth.totalActiveProducts}
              />
              <AuditItem
                label="Missing Short Meta Descriptions"
                count={seoHealth.missingShortDescription}
                total={seoHealth.totalActiveProducts}
              />
              <AuditItem
                label="Products Missing Images"
                count={seoHealth.missingImages}
                total={seoHealth.totalActiveProducts}
              />
              <AuditItem
                label="Missing Target Age Group"
                count={seoHealth.missingAgeGroup}
                total={seoHealth.totalActiveProducts}
              />
              <AuditItem
                label="Missing Material Details"
                count={seoHealth.missingMaterial}
                total={seoHealth.totalActiveProducts}
              />
            </div>
            <div className="mt-4 pt-3 border-t border-[#EAE4DC] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-500">
                Tip: Add age groups (e.g. &ldquo;3-5 Years&rdquo;) and material details to rank higher for Indian parent searches.
              </span>
              <Link
                href="/products"
                className="font-semibold text-[#B38B45] hover:underline flex items-center gap-1"
              >
                Open Product Catalog <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="bg-white rounded-2xl border border-[#EAE4DC] p-4 shadow-2xs">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
          {title}
        </span>
        <div className="w-8 h-8 rounded-lg bg-[#F7F2E7] flex items-center justify-center">
          <Icon className="w-4 h-4 text-[#B38B45]" />
        </div>
      </div>
      <p className="text-2xl font-bold text-[#202321] font-heading mt-2">{value}</p>
      <p className="text-[11px] text-slate-500 mt-0.5 truncate">{subtitle}</p>
    </div>
  );
}

function EmptyPanel({ message }: { message: string }) {
  return (
    <div className="py-10 text-center text-xs text-slate-500 bg-[#FAF8F5] rounded-xl border border-dashed border-[#EAE4DC]">
      {message}
    </div>
  );
}

function StatusPill({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div
      className={`flex items-center gap-2 px-3 py-2 rounded-xl border ${
        ok
          ? "bg-emerald-50 border-emerald-200 text-emerald-800"
          : "bg-amber-50 border-amber-200 text-amber-800"
      }`}
    >
      {ok ? (
        <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
      ) : (
        <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
      )}
      <span className="truncate font-medium">{label}</span>
    </div>
  );
}

function AuditItem({
  label,
  count,
  total,
}: {
  label: string;
  count: number;
  total: number;
}) {
  const clean = count === 0;
  return (
    <div
      className={`p-3.5 rounded-xl border ${
        clean ? "bg-emerald-50/60 border-emerald-200" : "bg-[#FAF8F5] border-[#EAE4DC]"
      }`}
    >
      <p className="text-slate-600 font-medium">{label}</p>
      <p
        className={`text-xl font-bold mt-1 ${
          clean ? "text-emerald-700" : "text-amber-700"
        }`}
      >
        {count} <span className="text-xs font-normal text-slate-400">/ {total}</span>
      </p>
    </div>
  );
}
