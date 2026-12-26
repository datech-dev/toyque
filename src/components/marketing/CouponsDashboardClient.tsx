"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Copy,
  Pause,
  Play,
  Trash2,
  Edit2,
  Sparkles,
  Download,
} from "lucide-react";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/utils";

interface CouponsDashboardClientProps {
  initialSummary: {
    totalCoupons: number;
    activeCoupons: number;
    scheduledCoupons: number;
    expiredCoupons: number;
    totalRedemptions: number;
    totalDiscountGiven: number;
    revenueGenerated: number;
    averageOrderValue: number;
  };
  initialCoupons: any[];
}

export function CouponsDashboardClient({
  initialSummary,
  initialCoupons,
}: CouponsDashboardClientProps) {
  const router = useRouter();
  const [coupons, setCoupons] = useState(initialCoupons);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkPrefix, setBulkPrefix] = useState("FEST");
  const [bulkCount, setBulkCount] = useState("10");
  const [generatedCodes, setGeneratedCodes] = useState<string[]>([]);

  const filtered = coupons.filter((c) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      c.code.toLowerCase().includes(q) ||
      (c.name || "").toLowerCase().includes(q);
    const matchesStatus = statusFilter === "ALL" || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleStatusChange = async (id: string, status: "ACTIVE" | "PAUSED" | "ARCHIVED") => {
    const res = await fetch(`/api/admin/coupons/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ statusOnly: true, status }),
    });
    if (!res.ok) {
      toast.error("Failed to update coupon status.");
      return;
    }
    setCoupons((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status, isActive: status === "ACTIVE" } : c))
    );
    toast.success(`Coupon marked as ${status}`);
  };

  const handleDuplicate = async (id: string) => {
    const res = await fetch(`/api/admin/coupons/${id}/duplicate`, { method: "POST" });
    const json = await res.json();
    if (!res.ok || !json.success) {
      toast.error("Failed to duplicate coupon.");
      return;
    }
    toast.success(`Duplicated as ${json.data.code}`);
    router.refresh();
    setCoupons((prev) => [
      { ...json.data, stats: { redemptions: 0, discountGiven: 0, revenue: 0 } },
      ...prev,
    ]);
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/admin/coupons/${id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      toast.error("Failed to delete/archive coupon.");
      return;
    }
    if (json.data?.action === "ARCHIVED") {
      setCoupons((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: "ARCHIVED", isActive: false } : c))
      );
      toast.success("Coupon has past redemptions — safely archived.");
    } else {
      setCoupons((prev) => prev.filter((c) => c.id !== id));
      toast.success("Coupon deleted.");
    }
  };

  const handleBulkGenerate = async () => {
    const res = await fetch("/api/admin/coupons/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prefix: bulkPrefix,
        count: Number(bulkCount || 10),
        length: 6,
      }),
    });
    const json = await res.json();
    if (res.ok && json?.data?.codes) {
      setGeneratedCodes(json.data.codes);
      toast.success(`Generated ${json.data.codes.length} unique codes`);
    }
  };

  const kpis = [
    { label: "Total Coupons", value: initialSummary.totalCoupons },
    { label: "Active", value: initialSummary.activeCoupons },
    { label: "Scheduled", value: initialSummary.scheduledCoupons },
    { label: "Expired", value: initialSummary.expiredCoupons },
    { label: "Total Redemptions", value: initialSummary.totalRedemptions },
    { label: "Discount Given", value: formatCurrency(initialSummary.totalDiscountGiven) },
    { label: "Coupon Revenue", value: formatCurrency(initialSummary.revenueGenerated) },
    { label: "Coupon AOV", value: formatCurrency(initialSummary.averageOrderValue) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#202321]">Coupons &amp; Offers</h1>
          <p className="text-xs text-slate-500">
            Create, target, schedule, and monitor TOYQUE coupons and promotions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setBulkOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#EAE4DC] text-xs font-bold text-[#202321] hover:border-[#B38B45] cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#B38B45]" />
            Bulk Code Generator
          </button>
          <a
            href="/api/admin/coupons/analytics?format=csv"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#EAE4DC] text-xs font-bold text-[#202321] hover:border-[#B38B45]"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </a>
          <Link
            href="/marketing/coupons/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#202321] text-white text-xs font-bold hover:bg-black"
          >
            <Plus className="w-4 h-4" />
            Create Coupon
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {kpis.map((k) => (
          <div key={k.label} className="bg-white rounded-2xl border border-[#EAE4DC] p-4 shadow-2xs">
            <p className="text-[11px] font-semibold text-slate-500">{k.label}</p>
            <p className="text-lg font-bold text-[#202321] mt-1">{k.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-[#EAE4DC] p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by code or name..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="PAUSED">Paused</option>
          <option value="DRAFT">Draft</option>
          <option value="EXPIRED">Expired</option>
          <option value="ARCHIVED">Archived</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-[#EAE4DC] overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#FAF8F5] border-b border-[#EAE4DC] text-slate-500 uppercase text-[10px]">
              <tr>
                <th className="px-4 py-3">Code / Name</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Discount</th>
                <th className="px-4 py-3">Min Cart</th>
                <th className="px-4 py-3">Usage</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE4DC]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    No coupons found. Create your first promotional offer!
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-[#FAF8F5]/60">
                    <td className="px-4 py-3">
                      <span className="font-mono font-bold text-[#202321]">{c.code}</span>
                      <p className="text-[11px] text-slate-500">{c.name || c.description || "—"}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full bg-[#F7F2E7] text-[#B38B45] font-semibold text-[10px]">
                        {c.promotionType}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {c.discountType === "PERCENTAGE"
                        ? `${c.discountValue}%`
                        : c.discountType === "FREE_SHIPPING"
                          ? "Free Shipping"
                          : c.discountType === "BUY_X_GET_Y"
                            ? `Buy ${c.buyQuantity} Get ${c.getQuantity}`
                            : formatCurrency(c.discountValue)}
                    </td>
                    <td className="px-4 py-3">{formatCurrency(c.minOrderAmount)}</td>
                    <td className="px-4 py-3 font-mono">
                      {c.stats?.redemptions ?? c.usedCount}
                      {c.usageLimit ? ` / ${c.usageLimit}` : ""}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          c.status === "ACTIVE"
                            ? "bg-emerald-50 text-emerald-700"
                            : c.status === "PAUSED"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/marketing/coupons/${c.id}`}
                          className="p-1.5 rounded-lg hover:bg-[#FAF8F5] text-slate-600"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(c.id)}
                          className="p-1.5 rounded-lg hover:bg-[#FAF8F5] text-slate-600 cursor-pointer"
                          title="Duplicate"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        {c.status === "ACTIVE" ? (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(c.id, "PAUSED")}
                            className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-700 cursor-pointer"
                            title="Pause"
                          >
                            <Pause className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(c.id, "ACTIVE")}
                            className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-700 cursor-pointer"
                            title="Activate"
                          >
                            <Play className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(c.id)}
                          className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer"
                          title="Delete / Archive"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bulk Generator Modal */}
      {bulkOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-[#EAE4DC] w-full max-w-md p-6 space-y-4">
            <h3 className="text-base font-bold text-[#202321]">Bulk Unique Code Generator</h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Prefix</label>
                <input type="text" value={bulkPrefix} onChange={(e) => setBulkPrefix(e.target.value.toUpperCase())} className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC]" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Count (1–200)</label>
                <input type="number" min="1" max="200" value={bulkCount} onChange={(e) => setBulkCount(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC]" />
              </div>
            </div>
            <button
              type="button"
              onClick={handleBulkGenerate}
              className="w-full py-2.5 rounded-xl bg-[#202321] text-white text-xs font-bold cursor-pointer"
            >
              Generate Codes
            </button>
            {generatedCodes.length > 0 && (
              <textarea
                readOnly
                rows={6}
                value={generatedCodes.join("\n")}
                className="w-full p-3 text-xs font-mono bg-[#FAF8F5] border border-[#EAE4DC] rounded-xl"
              />
            )}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setBulkOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
