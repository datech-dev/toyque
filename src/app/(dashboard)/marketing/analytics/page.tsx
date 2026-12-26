import { requireAdmin } from "@/lib/auth";
import { getCouponAnalytics } from "@/services/coupon-management.service";
import { Download, TrendingUp } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MarketingAnalyticsPage() {
  await requireAdmin();
  const data = await getCouponAnalytics();
  const s = data.summary;

  const kpis = [
    { label: "Total Coupon Redemptions", value: s.totalUsage },
    { label: "Unique Customers", value: s.uniqueCustomers },
    { label: "Total Discount Given", value: formatCurrency(s.totalDiscountGiven) },
    { label: "Gross Order Value", value: formatCurrency(s.grossOrderValue) },
    { label: "Net Revenue", value: formatCurrency(s.netRevenue) },
    { label: "Average Order Value", value: formatCurrency(s.averageOrderValue) },
    { label: "First-Time vs Returning", value: `${s.firstTimeCustomers} / ${s.returningCustomers}` },
    { label: "Expired Unused Coupons", value: s.expiredUnusedCount },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#202321] flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#B38B45]" />
            <span>Offer Analytics &amp; Performance</span>
          </h1>
          <p className="text-xs text-slate-500">
            Track revenue, discounts, customer acquisition, and coupon ROI.
          </p>
        </div>
        <a
          href="/api/admin/coupons/analytics?format=csv"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#202321] text-white text-xs font-bold hover:bg-black"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV Report
        </a>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {kpis.map((k) => (
          <div key={k.label} className="bg-white rounded-2xl border border-[#EAE4DC] p-4 shadow-2xs">
            <p className="text-[11px] font-semibold text-slate-500">{k.label}</p>
            <p className="text-lg font-bold text-[#202321] mt-1">{k.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-[#EAE4DC] p-6 space-y-3">
        <h2 className="text-sm font-bold text-[#202321]">Most Popular Coupons</h2>
        {data.popularCoupons.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">No redeemed coupon orders recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#FAF8F5] text-slate-500 uppercase text-[10px]">
                <tr>
                  <th className="px-3 py-2">Code</th>
                  <th className="px-3 py-2">Usage</th>
                  <th className="px-3 py-2">Unique Customers</th>
                  <th className="px-3 py-2">Discount Given</th>
                  <th className="px-3 py-2">Net Revenue</th>
                  <th className="px-3 py-2">AOV</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE4DC]">
                {data.popularCoupons.map((c) => (
                  <tr key={c.couponId}>
                    <td className="px-3 py-2 font-mono font-bold">{c.code}</td>
                    <td className="px-3 py-2">{c.usage}</td>
                    <td className="px-3 py-2">{c.uniqueCustomers}</td>
                    <td className="px-3 py-2">{formatCurrency(c.discountGiven)}</td>
                    <td className="px-3 py-2 font-semibold">{formatCurrency(c.netRevenue)}</td>
                    <td className="px-3 py-2">{formatCurrency(c.averageOrderValue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
