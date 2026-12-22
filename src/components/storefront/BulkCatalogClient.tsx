"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  Package,
  MessageCircle,
  Plus,
  Minus,
  Trash2,
  Check,
  ShieldCheck,
  ShoppingBag,
  X,
  Clock,
} from "lucide-react";
import type {
  BulkCatalogItem,
  BulkCatalogCategory,
} from "@/services/bulk-buyer.service";
import { formatCurrency } from "@/lib/utils";

interface BulkCatalogClientProps {
  products: BulkCatalogItem[];
  categories: BulkCatalogCategory[];
  whatsappNumber: string;
  customerName: string | null;
}

interface QuoteItem {
  id: string;
  code: string | null;
  name: string;
  packSize: string | null;
  bulkPrice: string;
  moq: number;
  qty: number;
}

const PRICE_PRESETS = [
  { id: "all", label: "All Prices", min: "", max: "" },
  { id: "under50", label: "Under ₹50", min: "", max: "50" },
  { id: "50-100", label: "₹50 – ₹100", min: "50", max: "100" },
  { id: "100-200", label: "₹100 – ₹200", min: "100", max: "200" },
  { id: "200+", label: "₹200+", min: "200", max: "" },
] as const;

export function BulkCatalogClient({
  products,
  categories,
  whatsappNumber,
  customerName,
}: BulkCatalogClientProps) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [quoteItems, setQuoteItems] = useState<Record<string, QuoteItem>>({});
  const [isTrayOpen, setIsTrayOpen] = useState(false);
  const [eventNote, setEventNote] = useState("");

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const minNum = minPrice.trim() !== "" ? Number(minPrice) : null;
    const maxNum = maxPrice.trim() !== "" ? Number(maxPrice) : null;
    return products.filter((p) => {
      if (selectedCategory !== "all" && p.category !== selectedCategory) {
        return false;
      }
      if (availableOnly && !p.isAvailable) {
        return false;
      }
      const price = Number(p.bulkPrice);
      if (minNum !== null && Number.isFinite(minNum) && price < minNum) {
        return false;
      }
      if (maxNum !== null && Number.isFinite(maxNum) && price > maxNum) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.code && p.code.toLowerCase().includes(q)) ||
        (p.targetAgeGroup && p.targetAgeGroup.toLowerCase().includes(q)) ||
        (p.description && p.description.toLowerCase().includes(q))
      );
    });
  }, [products, search, selectedCategory, availableOnly, minPrice, maxPrice]);

  const quoteList = useMemo(() => Object.values(quoteItems), [quoteItems]);
  const totalQuoteUnits = useMemo(
    () => quoteList.reduce((sum, item) => sum + item.qty, 0),
    [quoteList]
  );
  const estimatedQuoteTotal = useMemo(
    () =>
      quoteList.reduce(
        (sum, item) => sum + Number(item.bulkPrice) * item.qty,
        0
      ),
    [quoteList]
  );

  function addToQuote(item: BulkCatalogItem) {
    const minQty = Math.max(25, item.moq);
    setQuoteItems((prev) => {
      const existing = prev[item.id];
      const nextQty = existing ? existing.qty + minQty : minQty;
      return {
        ...prev,
        [item.id]: {
          id: item.id,
          code: item.code,
          name: item.name,
          packSize: item.packSize,
          bulkPrice: item.bulkPrice,
          moq: minQty,
          qty: nextQty,
        },
      };
    });
  }

  function updateQuoteQty(id: string, nextQty: number) {
    setQuoteItems((prev) => {
      const existing = prev[id];
      if (!existing) return prev;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return {
        ...prev,
        [id]: { ...existing, qty: nextQty },
      };
    });
  }

  function removeQuoteItem(id: string) {
    setQuoteItems((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  }

  function buildSingleItemWhatsAppUrl(item: BulkCatalogItem) {
    const minQty = Math.max(25, item.moq);
    const lines = [
      `Hi, I'm interested in a Return Gifts order (MOQ 25+).`,
      customerName ? `Name: ${customerName}` : null,
      ``,
      `Product: ${item.name}`,
      item.code ? `Code: ${item.code}` : null,
      item.packSize ? `Pack: ${item.packSize}` : null,
      `MOQ / Qty Needed: ${minQty}+ pcs`,
      `Return Gift Price: ₹${item.bulkPrice}/pc`,
      `Lead Time: ${item.leadTimeLabel || `${item.leadTimeDays} days`}`,
    ].filter(Boolean);
    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
      lines.join("\n")
    )}`;
  }

  function buildBulkQuoteWhatsAppUrl() {
    const lines = [
      `Hi! I'd like to request a Return Gifts quote (MOQ 25+):`,
      customerName ? `Name: ${customerName}` : "",
      eventNote.trim() ? `Event / Delivery Note: ${eventNote.trim()}` : "",
      "",
      ...quoteList.map((item, idx) => {
        const lineTotal = (Number(item.bulkPrice) * item.qty).toFixed(2);
        const codePart = item.code ? ` | Code: ${item.code}` : "";
        return `${idx + 1}. ${item.name}${codePart} | Qty: ${item.qty} | ₹${item.bulkPrice}/pc (Est. ₹${lineTotal})`;
      }),
      "",
      `Total Items: ${quoteList.length} | Total Units: ${totalQuoteUnits}`,
      `Estimated Total: ₹${estimatedQuoteTotal.toFixed(2)}`,
    ].filter((l) => l !== "");
    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
      lines.join("\n")
    )}`;
  }

  return (
    <div className="bg-[#EDF3FF]/35 min-h-screen pb-28">
      {/* Header Banner */}
      <div className="bg-[#1E2251] text-white border-b border-[#1E2251]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#FFC93C] text-[#1E2251]">
                  <ShieldCheck className="w-3.5 h-3.5" /> Return Gifts · MOQ 25+
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Return Gifts Catalogue
              </h1>
              <p className="text-sm text-white/80 mt-1.5 max-w-2xl">
                Curated birthday, school, and party return gifts with special wholesale pricing (minimum order quantity: <strong>25 pcs</strong>). Add items to your quote list and send directly on WhatsApp.
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href="/shop"
                className="px-4 py-2 text-xs font-bold rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-colors"
              >
                Shop All Toys
              </Link>
              <a
                href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
                  `Hi! I'd like to enquire about Return Gifts (MOQ 25+).`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-[#25D366] hover:bg-[#1EB956] text-white transition-colors shadow-sm"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Desk</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-4">
        <div className="bg-white rounded-2xl border border-[#E2E5F0] p-4 shadow-xs flex flex-col lg:flex-row lg:items-center gap-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#4A4F78] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by product name, code, category, or age group..."
              className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-[#E2E5F0] bg-[#EDF3FF]/25 text-[#1E2251] placeholder:text-[#4A4F78]/70 focus:outline-none focus:ring-2 focus:ring-[#FFC93C]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#1E2251]">
            <label className="inline-flex items-center gap-2 cursor-pointer px-3 py-2 rounded-xl border border-[#E2E5F0] bg-[#EDF3FF]/25 hover:bg-[#EDF3FF]/50 transition-colors">
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(e) => setAvailableOnly(e.target.checked)}
                className="rounded border-[#E2E5F0] text-[#1E2251] focus:ring-[#FFC93C]"
              />
              <span>Available Only</span>
            </label>

            <span className="text-[#4A4F78] px-2">
              {filteredProducts.length} item{filteredProducts.length === 1 ? "" : "s"}
            </span>
          </div>
        </div>

        {/* Price Range Filter */}
        <div className="bg-white rounded-2xl border border-[#E2E5F0] p-3.5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 md:pb-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#4A4F78] whitespace-nowrap mr-1">
              Price / pc:
            </span>
            {PRICE_PRESETS.map((preset) => {
              const active = minPrice === preset.min && maxPrice === preset.max;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setMinPrice(preset.min);
                    setMaxPrice(preset.max);
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap border transition-colors ${
                    active
                      ? "bg-[#FFC93C] text-[#1E2251] border-[#FFC93C]"
                      : "bg-[#EDF3FF]/30 text-[#1E2251] border-[#E2E5F0] hover:bg-[#EDF3FF]"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-xs shrink-0">
            <input
              type="number"
              min="0"
              inputMode="numeric"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="Min ₹"
              aria-label="Minimum price per piece"
              className="w-20 px-2.5 py-1.5 rounded-lg border border-[#E2E5F0] bg-[#EDF3FF]/25 text-[#1E2251] font-medium focus:outline-none focus:ring-2 focus:ring-[#FFC93C]"
            />
            <span className="text-[#4A4F78]">–</span>
            <input
              type="number"
              min="0"
              inputMode="numeric"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Max ₹"
              aria-label="Maximum price per piece"
              className="w-20 px-2.5 py-1.5 rounded-lg border border-[#E2E5F0] bg-[#EDF3FF]/25 text-[#1E2251] font-medium focus:outline-none focus:ring-2 focus:ring-[#FFC93C]"
            />
            {(minPrice !== "" || maxPrice !== "") && (
              <button
                type="button"
                onClick={() => {
                  setMinPrice("");
                  setMaxPrice("");
                }}
                className="text-[11px] font-bold text-[#4A4F78] hover:text-[#1E2251] px-1.5"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Category Pills */}
        {categories.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-colors ${
                selectedCategory === "all"
                  ? "bg-[#1E2251] text-white border-[#1E2251]"
                  : "bg-white text-[#1E2251] border-[#E2E5F0] hover:bg-[#EDF3FF]"
              }`}
            >
              All ({products.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.name}
                type="button"
                onClick={() => setSelectedCategory(cat.name)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-colors ${
                  selectedCategory === cat.name
                    ? "bg-[#1E2251] text-white border-[#1E2251]"
                    : "bg-white text-[#1E2251] border-[#E2E5F0] hover:bg-[#EDF3FF]"
                }`}
              >
                {cat.name} ({cat.count})
              </button>
            ))}
          </div>
        )}

        {/* Catalog Grid */}
        {filteredProducts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E2E5F0] p-12 text-center shadow-xs">
            <Package className="w-10 h-10 text-[#4A4F78]/60 mx-auto mb-3" />
            <h2 className="text-base font-extrabold text-[#1E2251]">
              {products.length === 0
                ? "Return Gifts catalogue is being updated"
                : "No matching items found"}
            </h2>
            <p className="text-xs text-[#4A4F78] mt-1 max-w-md mx-auto">
              {products.length === 0
                ? "New return gift items are added regularly. Reach out on WhatsApp for our latest wholesale price list."
                : "Try adjusting your search or clearing the category filter."}
            </p>
            {products.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setSelectedCategory("all");
                  setAvailableOnly(false);
                  setMinPrice("");
                  setMaxPrice("");
                }}
                className="mt-4 px-4 py-2 text-xs font-bold rounded-xl bg-[#FFC93C] text-[#1E2251] hover:bg-[#F5B400] transition-colors"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredProducts.map((item) => {
              const inQuote = quoteItems[item.id];
              const bulkNum = Number(item.bulkPrice);
              const mrpNum = item.mrp ? Number(item.mrp) : null;
              const savingsPct =
                mrpNum && mrpNum > bulkNum
                  ? Math.round(((mrpNum - bulkNum) / mrpNum) * 100)
                  : 0;
              const leadLabel =
                item.leadTimeLabel ||
                (item.leadTimeDays > 0
                  ? `Ships in ${item.leadTimeDays} days`
                  : "Ready to dispatch");

              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-[#E2E5F0] overflow-hidden shadow-xs hover:border-[#1E2251]/40 transition-colors flex flex-col"
                >
                  {/* Image */}
                  <div className="relative aspect-square bg-[#EDF3FF]/40 overflow-hidden">
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#4A4F78]/40">
                        <Package className="w-10 h-10" />
                      </div>
                    )}

                    <span
                      className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold shadow-xs ${
                        item.isAvailable
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-700 text-white"
                      }`}
                    >
                      {item.isAvailable ? "Available" : "Temporarily Unavailable"}
                    </span>

                    {savingsPct > 0 && (
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#FFC93C] text-[#1E2251] shadow-xs">
                        {savingsPct}% off MRP
                      </span>
                    )}
                  </div>

                  {/* Body */}
                  <div className="p-4 flex-1 flex flex-col gap-2.5">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#4A4F78]">
                        {item.category}
                        {item.targetAgeGroup ? ` · ${item.targetAgeGroup}` : ""}
                      </p>
                      <h2 className="text-sm font-extrabold text-[#1E2251] mt-0.5 line-clamp-2">
                        {item.name}
                      </h2>
                      {item.description && (
                        <p className="text-[11px] text-[#4A4F78] mt-1 line-clamp-2">
                          {item.description}
                        </p>
                      )}
                    </div>

                    {/* MOQ & Lead Time */}
                    <div className="space-y-1.5 bg-[#EDF3FF]/35 px-2.5 py-2 rounded-lg border border-[#E2E5F0]/70 text-[11px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#1E2251]">
                          MOQ: {Math.max(25, item.moq)} pcs
                        </span>
                        {item.code && (
                          <span className="font-mono text-[#4A4F78] truncate">
                            {item.code}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[#4A4F78]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#1E2251]" />
                          {leadLabel}
                        </span>
                        {item.packSize && <span>{item.packSize}</span>}
                      </div>
                    </div>

                    {/* Pricing */}
                    <div className="mt-auto pt-1 flex items-baseline gap-2 flex-wrap">
                      <span className="text-lg font-extrabold text-[#1E2251]">
                        {formatCurrency(bulkNum)}
                        <span className="text-[11px] font-semibold text-[#4A4F78]">
                          {" "}/ pc
                        </span>
                      </span>
                      {mrpNum && mrpNum > bulkNum && (
                        <span className="text-xs text-[#4A4F78] line-through">
                          MRP {formatCurrency(mrpNum)}
                        </span>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 pt-1">
                      {inQuote ? (
                        <div className="flex-1 flex items-center justify-between rounded-xl border border-[#1E2251] bg-[#1E2251] text-white px-1.5 py-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuoteQty(
                                item.id,
                                inQuote.qty <= Math.max(25, item.moq) ? 0 : inQuote.qty - 1
                              )
                            }
                            aria-label="Decrease quantity"
                            className="w-7 h-7 rounded-lg hover:bg-white/15 flex items-center justify-center"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-bold inline-flex items-center gap-1">
                            <Check className="w-3 h-3 text-[#FFC93C]" /> {inQuote.qty} pcs
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuoteQty(item.id, inQuote.qty + 1)}
                            aria-label="Increase quantity"
                            className="w-7 h-7 rounded-lg hover:bg-white/15 flex items-center justify-center"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addToQuote(item)}
                          disabled={!item.isAvailable}
                          className="flex-1 py-2 px-3 rounded-xl text-xs font-bold bg-[#FFC93C] hover:bg-[#F5B400] disabled:bg-slate-200 disabled:text-slate-500 text-[#1E2251] transition-colors inline-flex items-center justify-center gap-1.5 shadow-xs"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{item.isAvailable ? "Add to Quote" : "Unavailable"}</span>
                        </button>
                      )}

                      <a
                        href={buildSingleItemWhatsAppUrl(item)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Ask about this item on WhatsApp"
                        className="p-2 rounded-xl border border-[#25D366]/40 bg-[#25D366]/10 text-[#128C7E] hover:bg-[#25D366] hover:text-white transition-colors"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Sticky Bottom Quote Bar */}
      {quoteList.length > 0 && (
        <div className="fixed bottom-0 inset-x-0 z-40 bg-[#1E2251] text-white border-t border-white/10 shadow-2xl">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setIsTrayOpen(true)}
              className="flex items-center gap-3 text-left"
            >
              <div className="w-10 h-10 rounded-xl bg-[#FFC93C] text-[#1E2251] flex items-center justify-center font-extrabold">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-extrabold">
                  {quoteList.length} item{quoteList.length === 1 ? "" : "s"} · {totalQuoteUnits} pcs selected
                </p>
                <p className="text-[11px] text-white/75">
                  Est. {formatCurrency(estimatedQuoteTotal)} · Tap to review
                </p>
              </div>
            </button>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setIsTrayOpen(true)}
                className="flex-1 sm:flex-initial px-4 py-2.5 text-xs font-bold rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-colors"
              >
                Review List
              </button>
              <a
                href={buildBulkQuoteWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-xs font-bold rounded-xl bg-[#25D366] hover:bg-[#1EB956] text-white transition-colors shadow-sm"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Request Quote on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Quote Tray Modal */}
      {isTrayOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E5F0] flex items-center justify-between bg-[#EDF3FF]/40">
              <div>
                <h2 className="text-base font-extrabold text-[#1E2251]">
                  Return Gifts Quote Request
                </h2>
                <p className="text-xs text-[#4A4F78]">
                  Minimum 25 pcs per item · Send directly to our WhatsApp desk
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsTrayOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#E2E5F0] text-[#1E2251]"
                aria-label="Close quote drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3 flex-1">
              {quoteList.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl border border-[#E2E5F0] bg-[#EDF3FF]/20 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#1E2251] truncate">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-[#4A4F78]">
                      {formatCurrency(Number(item.bulkPrice))} / pc
                      {item.code ? ` · ${item.code}` : ""}
                      {` · MOQ ${item.moq}`}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="number"
                      min={item.moq}
                      value={item.qty}
                      onChange={(e) =>
                        updateQuoteQty(
                          item.id,
                          Math.max(item.moq, Number(e.target.value) || item.moq)
                        )
                      }
                      aria-label={`Quantity for ${item.name}`}
                      className="w-16 text-xs font-bold text-center rounded-lg border border-[#E2E5F0] bg-white py-1.5 px-1 text-[#1E2251]"
                    />
                    <button
                      type="button"
                      onClick={() => removeQuoteItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}

              <div className="pt-2">
                <label className="block text-xs font-bold text-[#1E2251] mb-1">
                  Event date / packaging note (optional)
                </label>
                <textarea
                  rows={2}
                  value={eventNote}
                  onChange={(e) => setEventNote(e.target.value)}
                  placeholder="e.g., Birthday return gifts needed by 15th next month, gift wrap preferred..."
                  className="w-full text-xs rounded-xl border border-[#E2E5F0] px-3 py-2 text-[#1E2251] focus:outline-none focus:ring-2 focus:ring-[#FFC93C]"
                />
              </div>
            </div>

            <div className="px-5 py-4 border-t border-[#E2E5F0] bg-[#EDF3FF]/30 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#4A4F78] font-medium">
                  Total ({totalQuoteUnits} pcs)
                </span>
                <span className="text-base font-extrabold text-[#1E2251]">
                  {formatCurrency(estimatedQuoteTotal)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setQuoteItems({});
                    setIsTrayOpen(false);
                  }}
                  className="px-4 py-2.5 text-xs font-bold rounded-xl border border-[#E2E5F0] bg-white text-[#4A4F78] hover:bg-rose-50 hover:text-rose-600 transition-colors"
                >
                  Clear All
                </button>
                <a
                  href={buildBulkQuoteWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-xs font-bold rounded-xl bg-[#25D366] hover:bg-[#1EB956] text-white transition-colors shadow-sm"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Send Quote on WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
