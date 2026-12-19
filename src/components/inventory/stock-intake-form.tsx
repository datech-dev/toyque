"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  intakeBatchStockAction,
  adjustStockAction,
} from "@/actions/inventory.actions";
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";
import {
  Loader2,
  Plus,
  Minus,
  Trash2,
  Search,
  X,
  PackagePlus,
  ClipboardList,
  Sliders,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

export interface VariantOption {
  id: string;
  sku: string;
  barcode?: string;
  productName?: string;
  variantName?: string;
  name: string;
  categoryName?: string;
  imageUrl?: string;
  stock: number;
  reorderThreshold?: number;
  costPrice?: number;
  sellingPrice?: number;
}

interface PoLineItem {
  variantId: string;
  quantity: number;
  unitCostPrice: number;
}

interface StockIntakeFormProps {
  variants: VariantOption[];
}

export function StockIntakeForm({ variants }: StockIntakeFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"INTAKE" | "ADJUSTMENT">("INTAKE");

  // Purchase Order State
  const [searchQuery, setSearchQuery] = useState("");
  const [stockFilter, setStockFilter] = useState<"all" | "low" | "out">("all");
  const [poItems, setPoItems] = useState<PoLineItem[]>([]);
  const [referenceNumber, setReferenceNumber] = useState("");
  const [supplierName, setSupplierName] = useState("");
  const [notes, setNotes] = useState("");

  // Adjustment State
  const [adjSearchQuery, setAdjSearchQuery] = useState("");
  const [adjVariantId, setAdjVariantId] = useState(variants[0]?.id || "");
  const [adjDelta, setAdjDelta] = useState(0);
  const [isDamagedWriteOff, setIsDamagedWriteOff] = useState(false);
  const [reason, setReason] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.resolve().then(() => {
      setReferenceNumber((prev) => prev || `PO-${Date.now().toString().slice(-6)}`);
    });
  }, []);

  const variantMap = useMemo(() => {
    const map = new Map<string, VariantOption>();
    for (const v of variants) map.set(v.id, v);
    return map;
  }, [variants]);

  const poQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of poItems) map.set(item.variantId, item.quantity);
    return map;
  }, [poItems]);

  const lowStockCount = useMemo(
    () => variants.filter((v) => v.stock > 0 && v.stock <= (v.reorderThreshold ?? 5)).length,
    [variants]
  );
  const outOfStockCount = useMemo(
    () => variants.filter((v) => v.stock <= 0).length,
    [variants]
  );

  const filteredVariants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return variants.filter((v) => {
      if (stockFilter === "low" && !(v.stock > 0 && v.stock <= (v.reorderThreshold ?? 5))) {
        return false;
      }
      if (stockFilter === "out" && v.stock > 0) {
        return false;
      }
      if (!q) return true;
      return (
        v.name.toLowerCase().includes(q) ||
        v.sku.toLowerCase().includes(q) ||
        (v.barcode || "").toLowerCase().includes(q) ||
        (v.categoryName || "").toLowerCase().includes(q)
      );
    });
  }, [variants, searchQuery, stockFilter]);

  const filteredAdjustmentVariants = useMemo(() => {
    const q = adjSearchQuery.trim().toLowerCase();
    if (!q) return variants;
    return variants.filter(
      (v) =>
        v.name.toLowerCase().includes(q) ||
        v.sku.toLowerCase().includes(q) ||
        (v.barcode || "").toLowerCase().includes(q)
    );
  }, [variants, adjSearchQuery]);

  const addProductToPo = (variant: VariantOption) => {
    setPoItems((prev) => {
      const existing = prev.find((i) => i.variantId === variant.id);
      if (existing) {
        return prev.map((i) =>
          i.variantId === variant.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...prev,
        {
          variantId: variant.id,
          quantity: 10,
          unitCostPrice: variant.costPrice ?? 0,
        },
      ];
    });
  };

  const updatePoItemQty = (variantId: string, nextQty: number) => {
    if (nextQty <= 0) {
      setPoItems((prev) => prev.filter((i) => i.variantId !== variantId));
      return;
    }
    setPoItems((prev) =>
      prev.map((i) => (i.variantId === variantId ? { ...i, quantity: nextQty } : i))
    );
  };

  const updatePoItemCost = (variantId: string, cost: number) => {
    setPoItems((prev) =>
      prev.map((i) =>
        i.variantId === variantId ? { ...i, unitCostPrice: Math.max(0, cost) } : i
      )
    );
  };

  const removePoItem = (variantId: string) => {
    setPoItems((prev) => prev.filter((i) => i.variantId !== variantId));
  };

  const totalUnits = poItems.reduce((sum, i) => sum + i.quantity, 0);
  const totalPoValue = poItems.reduce(
    (sum, i) => sum + i.quantity * (i.unitCostPrice || 0),
    0
  );

  const handleSubmitPo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!referenceNumber.trim()) {
      setError("Please enter a PO / Reference Number.");
      return;
    }
    if (poItems.length === 0) {
      setError("Please search and add at least one product to this Purchase Order.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const res = await intakeBatchStockAction({
        referenceNumber: referenceNumber.trim(),
        supplierName: supplierName.trim() || undefined,
        notes: notes.trim() || undefined,
        items: poItems.map((i) => ({
          variantId: i.variantId,
          quantity: i.quantity,
          unitCostPrice: i.unitCostPrice >= 0 ? i.unitCostPrice : undefined,
        })),
      });

      if (!res.success) {
        setError(res.error || "Failed to create purchase order");
        return;
      }

      toast.success(
        `Purchase Order ${referenceNumber} recorded (${totalUnits} units across ${poItems.length} products).`
      );
      router.push("/inventory");
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjVariantId) {
      setError("Please select a product variant.");
      return;
    }
    if (adjDelta === 0) {
      setError("Adjustment quantity cannot be zero.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const res = await adjustStockAction({
        variantId: adjVariantId,
        deltaQuantity: Number(adjDelta),
        isDamagedWriteOff,
        reason: reason || "Manual stock correction",
      });

      if (!res.success) {
        setError(res.error || "Failed to adjust stock");
        return;
      }

      toast.success("Inventory adjustment applied.");
      router.push("/inventory");
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const selectedAdjVariant = variantMap.get(adjVariantId);

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-xs text-red-600 font-medium flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Mode Toggle */}
      <div className="flex flex-wrap gap-2 p-1 bg-muted rounded-xl w-fit border border-border/60">
        <button
          type="button"
          onClick={() => {
            setMode("INTAKE");
            setError("");
          }}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
            mode === "INTAKE"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <ClipboardList className="w-3.5 h-3.5" />
          <span>Create Purchase Order (Stock Intake)</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("ADJUSTMENT");
            setError("");
          }}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
            mode === "ADJUSTMENT"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Stock Correction / Write-off</span>
        </button>
      </div>

      {mode === "INTAKE" ? (
        <form onSubmit={handleSubmitPo} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Extensive Product Search & Catalog Browser */}
          <div className="lg:col-span-7 bg-card rounded-2xl border border-border/60 shadow-sm overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-border/60 space-y-3 bg-muted/20">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-foreground">
                    1. Search &amp; Add Products
                  </h2>
                  <p className="text-[11px] text-muted-foreground">
                    Search by product name, SKU, barcode, or category and click Add to PO.
                  </p>
                </div>
                <span className="text-[11px] font-mono text-muted-foreground">
                  {filteredVariants.length} of {variants.length} shown
                </span>
              </div>

              {/* Search Input */}
              <div className="relative">
                <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search product name, SKU, barcode, or category..."
                  className="w-full pl-9 pr-9 py-2.5 text-xs rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Quick Filter Pills */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setStockFilter("all")}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                    stockFilter === "all"
                      ? "bg-foreground text-background border-foreground"
                      : "bg-background text-muted-foreground border-border hover:text-foreground"
                  }`}
                >
                  All Products ({variants.length})
                </button>
                <button
                  type="button"
                  onClick={() => setStockFilter("low")}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                    stockFilter === "low"
                      ? "bg-amber-600 text-white border-amber-600"
                      : "bg-background text-amber-700 border-amber-200 hover:bg-amber-50"
                  }`}
                >
                  Low Stock ({lowStockCount})
                </button>
                <button
                  type="button"
                  onClick={() => setStockFilter("out")}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                    stockFilter === "out"
                      ? "bg-rose-600 text-white border-rose-600"
                      : "bg-background text-rose-700 border-rose-200 hover:bg-rose-50"
                  }`}
                >
                  Out of Stock ({outOfStockCount})
                </button>
              </div>
            </div>

            {/* Product Results List */}
            <div className="divide-y divide-border/60 max-h-[600px] overflow-y-auto">
              {filteredVariants.length === 0 ? (
                <div className="p-10 text-center text-xs text-muted-foreground">
                  No products match &ldquo;{searchQuery}&rdquo;. Try another SKU, barcode, or product name.
                </div>
              ) : (
                filteredVariants.map((v) => {
                  const inPoQty = poQtyMap.get(v.id) || 0;
                  const isOut = v.stock <= 0;
                  const isLow = v.stock > 0 && v.stock <= (v.reorderThreshold ?? 5);

                  return (
                    <div
                      key={v.id}
                      className={`p-3.5 flex items-center justify-between gap-3 transition-colors ${
                        inPoQty > 0 ? "bg-emerald-500/5" : "hover:bg-muted/30"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <img
                          src={v.imageUrl || "/products/catalog/placeholder.webp"}
                          alt={v.name}
                          className="w-11 h-11 rounded-lg object-contain bg-muted/40 border border-border/60 p-0.5 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-foreground truncate">
                            {v.productName || v.name}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] text-muted-foreground">
                            <span className="font-mono font-semibold text-foreground/80">
                              {v.sku}
                            </span>
                            {v.variantName && v.variantName !== "Standard" && (
                              <span>• {v.variantName}</span>
                            )}
                            {v.categoryName && (
                              <span className="px-1.5 py-0.2 rounded bg-muted text-[10px]">
                                {v.categoryName}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 mt-1 text-[11px]">
                            <span
                              className={`font-semibold ${
                                isOut
                                  ? "text-rose-600"
                                  : isLow
                                    ? "text-amber-600"
                                    : "text-emerald-600"
                              }`}
                            >
                              In Stock: {v.stock}
                            </span>
                            <span className="text-muted-foreground">
                              Last Cost: <strong className="text-foreground">{formatCurrency(v.costPrice ?? 0)}</strong>
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => addProductToPo(v)}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
                          inPoQty > 0
                            ? "bg-emerald-600 text-white hover:bg-emerald-700"
                            : "bg-primary text-primary-foreground hover:bg-primary/90"
                        }`}
                      >
                        {inPoQty > 0 ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>In PO ({inPoQty}) +1</span>
                          </>
                        ) : (
                          <>
                            <PackagePlus className="w-3.5 h-3.5" />
                            <span>Add to PO</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* RIGHT: Purchase Order Builder & Line Items */}
          <div className="lg:col-span-5 bg-card rounded-2xl border border-border/60 shadow-sm p-4 sm:p-5 space-y-4 lg:sticky lg:top-6">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div>
                <h2 className="text-sm font-bold text-foreground">
                  2. Purchase Order Details
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  Review quantities and unit cost before recording stock.
                </p>
              </div>
              {poItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPoItems([])}
                  className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  Clear All
                </button>
              )}
            </div>

            {/* PO Header Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  PO Reference # <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  value={referenceNumber}
                  onChange={(e) => setReferenceNumber(e.target.value)}
                  className="w-full text-xs rounded-lg border border-border bg-background px-3 py-2 font-mono"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Supplier / Vendor (Optional)
                </label>
                <input
                  type="text"
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  placeholder="e.g. ToyWorld Distributors"
                  className="w-full text-xs rounded-lg border border-border bg-background px-3 py-2"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                Notes (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Invoice #1234, received in good condition"
                className="w-full text-xs rounded-lg border border-border bg-background px-3 py-2"
              />
            </div>

            {/* Line Items */}
            <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
              {poItems.length === 0 ? (
                <div className="p-6 rounded-xl border border-dashed border-border text-center text-xs text-muted-foreground bg-muted/20">
                  No products added yet. Search on the left and click{" "}
                  <strong>Add to PO</strong> to add items.
                </div>
              ) : (
                poItems.map((item) => {
                  const v = variantMap.get(item.variantId);
                  if (!v) return null;
                  const lineTotal = item.quantity * (item.unitCostPrice || 0);

                  return (
                    <div
                      key={item.variantId}
                      className="p-3 rounded-xl bg-muted/25 border border-border/60 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-foreground truncate">
                            {v.productName || v.name}
                          </p>
                          <p className="text-[11px] font-mono text-muted-foreground">
                            {v.sku} • Current Stock: {v.stock}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removePoItem(item.variantId)}
                          aria-label={`Remove ${v.name}`}
                          className="p-1 text-muted-foreground hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2 items-end">
                        <div>
                          <label className="block text-[10px] font-semibold text-muted-foreground mb-1">
                            Receive Qty
                          </label>
                          <div className="flex items-center border border-border rounded-lg bg-background">
                            <button
                              type="button"
                              onClick={() => updatePoItemQty(item.variantId, item.quantity - 1)}
                              className="p-1.5 hover:bg-muted text-muted-foreground cursor-pointer"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <input
                              type="number"
                              min="1"
                              value={item.quantity}
                              onChange={(e) =>
                                updatePoItemQty(
                                  item.variantId,
                                  Math.max(1, parseInt(e.target.value, 10) || 1)
                                )
                              }
                              className="w-full text-center text-xs font-mono font-bold bg-transparent focus:outline-none py-1"
                            />
                            <button
                              type="button"
                              onClick={() => updatePoItemQty(item.variantId, item.quantity + 1)}
                              className="p-1.5 hover:bg-muted text-muted-foreground cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] font-semibold text-muted-foreground mb-1">
                            Unit Cost (₹)
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.unitCostPrice}
                            onChange={(e) =>
                              updatePoItemCost(
                                item.variantId,
                                parseFloat(e.target.value) || 0
                              )
                            }
                            className="w-full px-2 py-1.5 text-xs font-mono rounded-lg border border-border bg-background"
                          />
                        </div>

                        <div className="text-right pb-1">
                          <span className="block text-[10px] text-muted-foreground">
                            Line Total
                          </span>
                          <span className="text-xs font-bold font-mono text-foreground">
                            {formatCurrency(lineTotal)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Totals & Submit */}
            <div className="pt-3 border-t border-border/60 space-y-3">
              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-muted-foreground">
                  <span>Products in PO</span>
                  <span className="font-mono font-semibold text-foreground">
                    {poItems.length}
                  </span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Total Units to Receive</span>
                  <span className="font-mono font-semibold text-foreground">
                    {totalUnits}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-bold text-foreground pt-1.5 border-t border-border/60">
                  <span>Total PO Value</span>
                  <span className="font-mono">{formatCurrency(totalPoValue)}</span>
                </div>
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => router.back()}
                  className="px-4 py-2.5 text-xs font-semibold rounded-xl border border-border hover:bg-muted cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || poItems.length === 0}
                  className="flex-1 px-5 py-2.5 text-xs font-bold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Complete Purchase Order ({totalUnits} units)</span>
                </button>
              </div>
            </div>
          </div>
        </form>
      ) : (
        <form onSubmit={handleSubmitAdjustment} className="max-w-2xl space-y-5">
          <div className="bg-card rounded-2xl border border-border/60 p-6 shadow-sm space-y-4">
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                Search &amp; Select Product Variant *
              </label>
              <div className="relative mb-2">
                <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={adjSearchQuery}
                  onChange={(e) => setAdjSearchQuery(e.target.value)}
                  placeholder="Filter by product name, SKU, or barcode..."
                  className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-border bg-background"
                />
              </div>
              <select
                value={adjVariantId}
                onChange={(e) => setAdjVariantId(e.target.value)}
                className="w-full text-xs rounded-lg border border-border bg-background px-3 py-2 font-mono"
                required
              >
                {filteredAdjustmentVariants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.sku} — {v.name} (Current: {v.stock} in stock)
                  </option>
                ))}
              </select>
              {selectedAdjVariant && (
                <p className="text-[11px] text-muted-foreground mt-1">
                  Current Available Stock:{" "}
                  <strong className="text-foreground">{selectedAdjVariant.stock}</strong>
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Quantity Change (Positive or Negative) *
                </label>
                <input
                  type="number"
                  value={adjDelta}
                  onChange={(e) => setAdjDelta(parseInt(e.target.value, 10) || 0)}
                  className="w-full text-xs rounded-lg border border-border bg-background px-3 py-2 font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Adjustment Reason *
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Audit discrepancy, Water damaged"
                  className="w-full text-xs rounded-lg border border-border bg-background px-3 py-2"
                  required
                />
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={isDamagedWriteOff}
                onChange={(e) => setIsDamagedWriteOff(e.target.checked)}
                className="rounded border-border text-primary"
              />
              <span className="text-xs text-foreground font-medium">
                Write off directly to Damaged Quarantine (Non-Dispatched Loss)
              </span>
            </label>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-border hover:bg-muted cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-1.5 cursor-pointer"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Apply Adjustment</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
