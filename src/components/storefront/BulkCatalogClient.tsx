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
  Sparkles,
  ShoppingBag,
  X,
} from "lucide-react";
import type {
  BulkCatalogProduct,
  BulkCatalogCategory,
  BulkCatalogVariant,
} from "@/services/bulk-buyer.service";
import { formatCurrency } from "@/lib/utils";

interface BulkCatalogClientProps {
  products: BulkCatalogProduct[];
  categories: BulkCatalogCategory[];
  whatsappNumber: string;
  customerName: string | null;
  isStaffPreview: boolean;
}

interface QuoteItem {
  productId: string;
  productName: string;
  variantId: string;
  variantName: string;
  sku: string;
  bulkPrice: string | null;
  sellingPrice: string;
  moq: number;
  qty: number;
}

export function BulkCatalogClient({
  products,
  categories,
  whatsappNumber,
  customerName,
  isStaffPreview,
}: BulkCatalogClientProps) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [bulkPricedOnly, setBulkPricedOnly] = useState(false);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [quoteItems, setQuoteItems] = useState<Record<string, QuoteItem>>({});
  const [isTrayOpen, setIsTrayOpen] = useState(false);
  const [eventNote, setEventNote] = useState("");

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== "all" && p.categorySlug !== selectedCategory) {
        return false;
      }
      if (inStockOnly && !p.variants.some((v) => v.availableQuantity > 0)) {
        return false;
      }
      if (bulkPricedOnly && !p.variants.some((v) => v.bulkPrice !== null)) {
        return false;
      }
      if (!q) return true;
      const inProduct =
        p.name.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        (p.targetAgeGroup && p.targetAgeGroup.toLowerCase().includes(q));
      const inVariants = p.variants.some(
        (v) =>
          v.sku.toLowerCase().includes(q) ||
          v.variantName.toLowerCase().includes(q) ||
          (v.color && v.color.toLowerCase().includes(q))
      );
      return inProduct || inVariants;
    });
  }, [products, search, selectedCategory, inStockOnly, bulkPricedOnly]);

  const quoteList = useMemo(() => Object.values(quoteItems), [quoteItems]);
  const totalQuoteUnits = useMemo(
    () => quoteList.reduce((sum, item) => sum + item.qty, 0),
    [quoteList]
  );
  const estimatedQuoteTotal = useMemo(() => {
    return quoteList.reduce((sum, item) => {
      if (item.bulkPrice === null) return sum;
      return sum + Number(item.bulkPrice) * item.qty;
    }, 0);
  }, [quoteList]);
  const hasUnpricedItems = useMemo(
    () => quoteList.some((item) => item.bulkPrice === null),
    [quoteList]
  );

  function getActiveVariant(product: BulkCatalogProduct): BulkCatalogVariant {
    const chosenId = selectedVariants[product.id];
    return product.variants.find((v) => v.id === chosenId) || product.variants[0];
  }

  function addToQuote(product: BulkCatalogProduct, variant: BulkCatalogVariant) {
    setQuoteItems((prev) => {
      const existing = prev[variant.id];
      const nextQty = existing ? existing.qty + variant.bulkMoq : variant.bulkMoq;
      return {
        ...prev,
        [variant.id]: {
          productId: product.id,
          productName: product.name,
          variantId: variant.id,
          variantName: variant.variantName,
          sku: variant.sku,
          bulkPrice: variant.bulkPrice,
          sellingPrice: variant.sellingPrice,
          moq: variant.bulkMoq,
          qty: nextQty,
        },
      };
    });
  }

  function updateQuoteQty(variantId: string, nextQty: number) {
    setQuoteItems((prev) => {
      const item = prev[variantId];
      if (!item) return prev;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[variantId];
        return copy;
      }
      return {
        ...prev,
        [variantId]: { ...item, qty: nextQty },
      };
    });
  }

  function removeQuoteItem(variantId: string) {
    setQuoteItems((prev) => {
      const copy = { ...prev };
      delete copy[variantId];
      return copy;
    });
  }

  function buildSingleItemWhatsAppUrl(product: BulkCatalogProduct, variant: BulkCatalogVariant) {
    const priceLine =
      variant.bulkPrice !== null
        ? `Bulk Price: ₹${variant.bulkPrice}/pc`
        : `Regular Price: ₹${variant.sellingPrice}/pc (Please share bulk quote)`;
    const lines = [
      `Hi, I'm interested in a bulk / return gift order.`,
      customerName ? `Account: ${customerName}` : null,
      ``,
      `Product: ${product.name}`,
      `Variant: ${variant.variantName}`,
      `SKU: ${variant.sku}`,
      `MOQ / Qty Needed: ${variant.bulkMoq}+ pcs`,
      priceLine,
      `Available Stock: ${variant.availableQuantity} pcs`,
    ].filter(Boolean);
    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(lines.join("\n"))}`;
  }

  function buildBulkQuoteWhatsAppUrl() {
    const lines: string[] = [
      `Hi! I'd like to request a bulk / return gift quote:`,
      customerName ? `Account: ${customerName}` : "",
      eventNote.trim() ? `Note / Event Date: ${eventNote.trim()}` : "",
      "",
      ...quoteList.map((item, idx) => {
        const priceInfo =
          item.bulkPrice !== null
            ? `₹${item.bulkPrice}/pc (Est. ₹${(Number(item.bulkPrice) * item.qty).toFixed(2)})`
            : `Quote requested`;
        return `${idx + 1}. ${item.productName} (${item.variantName}) | SKU: ${item.sku} | Qty: ${item.qty} | ${priceInfo}`;
      }),
      "",
      `Total Items: ${quoteList.length} | Total Units: ${totalQuoteUnits}`,
      hasUnpricedItems
        ? `Estimated Total (priced items only): ₹${estimatedQuoteTotal.toFixed(2)}`
        : `Estimated Total: ₹${estimatedQuoteTotal.toFixed(2)}`,
    ].filter((line) => line !== "");
    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(lines.join("\n"))}`;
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
                  <ShieldCheck className="w-3.5 h-3.5" /> Bulk Buyers Portal
                </span>
                {isStaffPreview && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/15 text-white border border-white/20">
                    Staff Preview Mode
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Wholesale &amp; Return Gift Catalogue
              </h1>
              <p className="text-sm text-white/80 mt-1.5 max-w-2xl">
                Exclusive bulk pricing, minimum order quantities (MOQ), and live warehouse stock for approved return gift partners. Add items to your quote list and send directly on WhatsApp.
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href="/account"
                className="px-4 py-2 text-xs font-bold rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-colors"
              >
                My Account
              </Link>
              <a
                href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
                  `Hi! I'm an approved bulk buyer${customerName ? ` (${customerName})` : ""} and have a quick enquiry about return gifts.`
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
              placeholder="Search by product name, SKU, color, or category..."
              className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-[#E2E5F0] bg-[#EDF3FF]/25 text-[#1E2251] placeholder:text-[#4A4F78]/70 focus:outline-none focus:ring-2 focus:ring-[#FFC93C]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#1E2251]">
            <label className="inline-flex items-center gap-2 cursor-pointer px-3 py-2 rounded-xl border border-[#E2E5F0] bg-[#EDF3FF]/25 hover:bg-[#EDF3FF]/50 transition-colors">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="rounded border-[#E2E5F0] text-[#1E2251] focus:ring-[#FFC93C]"
              />
              <span>In Stock Only</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer px-3 py-2 rounded-xl border border-[#E2E5F0] bg-[#EDF3FF]/25 hover:bg-[#EDF3FF]/50 transition-colors">
              <input
                type="checkbox"
                checked={bulkPricedOnly}
                onChange={(e) => setBulkPricedOnly(e.target.checked)}
                className="rounded border-[#E2E5F0] text-[#1E2251] focus:ring-[#FFC93C]"
              />
              <span>Bulk Priced Only</span>
            </label>

            <span className="text-[#4A4F78] px-2">
              {filteredProducts.length} product{filteredProducts.length === 1 ? "" : "s"}
            </span>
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
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-colors ${
                  selectedCategory === cat.slug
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
              No matching products found
            </h2>
            <p className="text-xs text-[#4A4F78] mt-1">
              Try adjusting your search or clearing the category and stock filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setSelectedCategory("all");
                setInStockOnly(false);
                setBulkPricedOnly(false);
              }}
              className="mt-4 px-4 py-2 text-xs font-bold rounded-xl bg-[#FFC93C] text-[#1E2251] hover:bg-[#F5B400] transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredProducts.map((product) => {
              const activeVariant = getActiveVariant(product);
              const inQuote = quoteItems[activeVariant.id];
              const hasBulkPrice = activeVariant.bulkPrice !== null;
              const bulkNum = hasBulkPrice ? Number(activeVariant.bulkPrice) : null;
              const sellingNum = Number(activeVariant.sellingPrice);
              const savingsPct =
                bulkNum !== null && sellingNum > bulkNum
                  ? Math.round(((sellingNum - bulkNum) / sellingNum) * 100)
                  : 0;

              return (
                <div
                  key={product.id}
                  className="bg-white rounded-2xl border border-[#E2E5F0] overflow-hidden shadow-xs hover:border-[#1E2251]/40 transition-colors flex flex-col"
                >
                  {/* Image */}
                  <div className="relative aspect-square bg-[#EDF3FF]/40 overflow-hidden">
                    {product.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#4A4F78]/40">
                        <Package className="w-10 h-10" />
                      </div>
                    )}

                    {/* Stock badge */}
                    <span
                      className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full text-[10px] font-bold shadow-xs ${
                        activeVariant.availableQuantity > 0
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-700 text-white"
                      }`}
                    >
                      {activeVariant.availableQuantity > 0
                        ? `${activeVariant.availableQuantity} in stock`
                        : "Made to order"}
                    </span>

                    {savingsPct > 0 && (
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#FFC93C] text-[#1E2251] shadow-xs">
                        {savingsPct}% off retail
                      </span>
                    )}
                  </div>

                  {/* Body */}
                  <div className="p-4 flex-1 flex flex-col gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#4A4F78]">
                        {product.categoryName}
                        {product.targetAgeGroup ? ` · ${product.targetAgeGroup}` : ""}
                      </p>
                      <h2 className="text-sm font-extrabold text-[#1E2251] mt-0.5 line-clamp-2">
                        {product.name}
                      </h2>
                    </div>

                    {/* Variant Picker */}
                    {product.variants.length > 1 ? (
                      <select
                        value={activeVariant.id}
                        onChange={(e) =>
                          setSelectedVariants((prev) => ({
                            ...prev,
                            [product.id]: e.target.value,
                          }))
                        }
                        aria-label={`Select variant for ${product.name}`}
                        className="w-full text-xs font-medium rounded-lg border border-[#E2E5F0] bg-[#EDF3FF]/30 px-2.5 py-1.5 text-[#1E2251] focus:outline-none focus:ring-2 focus:ring-[#FFC93C]"
                      >
                        {product.variants.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.variantName} ({v.availableQuantity} qty)
                          </option>
                        ))}
                      </select>
                    ) : (
                      <p className="text-xs text-[#4A4F78]">
                        {activeVariant.variantName}
                      </p>
                    )}

                    {/* SKU & MOQ */}
                    <div className="flex items-center justify-between text-[11px] text-[#4A4F78] bg-[#EDF3FF]/35 px-2.5 py-1.5 rounded-lg border border-[#E2E5F0]/70">
                      <span className="font-mono font-semibold text-[#1E2251] truncate mr-2">
                        {activeVariant.sku}
                      </span>
                      <span className="whitespace-nowrap font-bold text-[#1E2251]">
                        MOQ: {activeVariant.bulkMoq} pcs
                      </span>
                    </div>

                    {/* Pricing */}
                    <div className="mt-auto pt-1">
                      {hasBulkPrice ? (
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span className="text-lg font-extrabold text-[#1E2251]">
                            {formatCurrency(Number(activeVariant.bulkPrice))}
                            <span className="text-[11px] font-semibold text-[#4A4F78]">
                              {" "}/ pc
                            </span>
                          </span>
                          <span className="text-xs text-[#4A4F78] line-through">
                            {formatCurrency(sellingNum)}
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                            <Sparkles className="w-3 h-3" /> Quote on request
                          </span>
                          <span className="text-[11px] text-[#4A4F78]">
                            Retail: {formatCurrency(sellingNum)}
                          </span>
                        </div>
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
                                activeVariant.id,
                                inQuote.qty - activeVariant.bulkMoq < activeVariant.bulkMoq
                                  ? 0
                                  : inQuote.qty - 1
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
                            onClick={() => updateQuoteQty(activeVariant.id, inQuote.qty + 1)}
                            aria-label="Increase quantity"
                            className="w-7 h-7 rounded-lg hover:bg-white/15 flex items-center justify-center"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addToQuote(product, activeVariant)}
                          className="flex-1 py-2 px-3 rounded-xl text-xs font-bold bg-[#FFC93C] hover:bg-[#F5B400] text-[#1E2251] transition-colors inline-flex items-center justify-center gap-1.5 shadow-xs"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add to Quote</span>
                        </button>
                      )}

                      <a
                        href={buildSingleItemWhatsAppUrl(product, activeVariant)}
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
                  {estimatedQuoteTotal > 0
                    ? `Est. ${formatCurrency(estimatedQuoteTotal)}${hasUnpricedItems ? " (+ quoted items)" : ""}`
                    : "Tap to review & request quote"}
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
                  Bulk Quote Request
                </h2>
                <p className="text-xs text-[#4A4F78]">
                  Adjust quantities and send directly to our WhatsApp desk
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
                  key={item.variantId}
                  className="p-3 rounded-xl border border-[#E2E5F0] bg-[#EDF3FF]/20 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#1E2251] truncate">
                      {item.productName}
                    </p>
                    <p className="text-[11px] text-[#4A4F78] truncate">
                      {item.variantName} · <span className="font-mono">{item.sku}</span>
                    </p>
                    <p className="text-[11px] font-bold text-[#1E2251] mt-1">
                      {item.bulkPrice !== null
                        ? `${formatCurrency(Number(item.bulkPrice))} / pc`
                        : "Quote on request"}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="number"
                      min={1}
                      value={item.qty}
                      onChange={(e) =>
                        updateQuoteQty(item.variantId, Math.max(1, Number(e.target.value) || 1))
                      }
                      aria-label={`Quantity for ${item.productName}`}
                      className="w-16 text-xs font-bold text-center rounded-lg border border-[#E2E5F0] bg-white py-1.5 px-1 text-[#1E2251]"
                    />
                    <button
                      type="button"
                      onClick={() => removeQuoteItem(item.variantId)}
                      aria-label={`Remove ${item.productName}`}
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
                  {estimatedQuoteTotal > 0 ? formatCurrency(estimatedQuoteTotal) : "To be quoted"}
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
