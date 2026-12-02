"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Search, X, Plus, Package, Check, AlertTriangle } from "lucide-react";
import { searchCatalogueAction } from "@/actions/barcode.actions";
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";

interface CatalogItem {
  variantId: string;
  sku: string;
  barcode: string | null;
  variantName: string;
  productName: string;
  categoryName: string;
  sellingPrice: number;
  availableQuantity: number;
  imageUrl: string | null;
}

interface ManualProductSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectVariant: (variant: {
    variantId: string;
    sku: string;
    barcode: string | null;
    productName: string;
    variantName: string;
    unitPrice: number;
    availableQuantity: number;
  }) => void;
}

export function ManualProductSearchModal({
  isOpen,
  onClose,
  onSelectVariant,
}: ManualProductSearchModalProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CatalogItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const loadResults = useCallback(async (searchVal: string) => {
    setIsLoading(true);
    try {
      const data = await searchCatalogueAction(searchVal);
      setResults(data as CatalogItem[]);
    } catch {
      toast.error("Failed to load catalog items.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Focus input on open and load initial recent products
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      if (isOpen) {
        inputRef.current?.focus();
        loadResults("");
      } else {
        setQuery("");
        setResults([]);
      }
    });
    return () => {
      active = false;
    };
  }, [isOpen, loadResults]);

  // Escape key handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const handleQueryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    loadResults(val);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-2xs flex items-center justify-center p-3 sm:p-4 animate-fade-in">
      <div className="bg-white border border-[#EAE4DC] w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#EAE4DC]/70 bg-[#FAF8F5]">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#FAF4E7] border border-[#EAE4DC] flex items-center justify-center text-[#B38B45]">
              <Search className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold font-heading text-[#202321]">
                Manual Catalog Search
              </h3>
              <p className="text-[10px] text-slate-500">
                Find and add products to the bill without scanning
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-[#202321] hover:bg-[#EAE4DC]/50 transition-colors"
            title="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search Input Bar */}
        <div className="p-3 border-b border-[#EAE4DC]/60 bg-white">
          <div className="relative">
            <Search className="w-4 h-4 text-[#B38B45] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={handleQueryChange}
              placeholder="Search by product name, category, or SKU (e.g. Claw, Hair, RA-CL-15)..."
              className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] focus:bg-white focus:border-[#B38B45] focus:outline-none transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  loadResults("");
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#202321]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-3 scrollbar-thin divide-y divide-[#EAE4DC]/60 min-h-[260px]">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400 text-xs">
              <span className="animate-spin mb-2">⏳</span>
              <span>Searching catalog...</span>
            </div>
          ) : results.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-slate-500 text-xs">
              <Package className="w-8 h-8 text-slate-300 mb-2" />
              <p className="font-semibold text-[#202321]">No products found</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Try searching by different keyword, SKU, or category
              </p>
            </div>
          ) : (
            results.map((item) => {
              const isOutOfStock = item.availableQuantity <= 0;

              return (
                <div
                  key={item.variantId}
                  className="py-2.5 px-2 flex items-center justify-between gap-3 hover:bg-[#FAF8F5] transition-colors rounded-xl"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-[#202321] truncate">
                        {item.productName}
                      </h4>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#FAF4E7] text-[#B38B45] font-medium border border-[#EAE4DC] shrink-0">
                        {item.categoryName}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-slate-500 font-mono mt-0.5">
                      <span>{item.variantName}</span>
                      <span>•</span>
                      <span>SKU: {item.sku}</span>
                      {item.barcode && <span>• BC: {item.barcode}</span>}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <span className="text-xs font-bold font-mono text-[#202321]">
                        {formatCurrency(item.sellingPrice)}
                      </span>
                      <span
                        className={`block text-[9px] font-mono ${
                          isOutOfStock ? "text-rose-600 font-bold" : "text-slate-500"
                        }`}
                      >
                        {isOutOfStock ? "Out of Stock" : `${item.availableQuantity} in stock`}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={() => {
                        onSelectVariant({
                          variantId: item.variantId,
                          sku: item.sku,
                          barcode: item.barcode,
                          productName: item.productName,
                          variantName: item.variantName,
                          unitPrice: item.sellingPrice,
                          availableQuantity: item.availableQuantity,
                        });
                        toast.success(`Added ${item.productName}`);
                      }}
                      className="px-2.5 py-1.5 bg-[#202321] hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors disabled:opacity-30 disabled:cursor-not-allowed shadow-2xs"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#B38B45]" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-[#EAE4DC]/60 bg-[#FAF8F5] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 bg-white border border-[#EAE4DC] text-[#202321] hover:bg-[#FAF8F5] rounded-xl text-xs font-semibold transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

