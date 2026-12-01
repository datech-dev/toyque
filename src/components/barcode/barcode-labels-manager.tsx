"use client";

import React, { useState, useRef, useEffect, useTransition } from "react";
import Image from "next/image";
import {
  Search,
  Barcode,
  Printer,
  Sparkles,
  RotateCcw,
  Eye,
  X,
  Plus,
  Minus,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Package,
  Layers,
  ChevronDown,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { LabelVariantItem, BarcodePrintLabel } from "@/services/barcode.service";
import { BarcodeLabel, LabelSize } from "./barcode-label";
import {
  bulkGenerateBarcodesAction,
  fetchBarcodePrintDataAction,
  lookupBarcodeAction,
} from "@/actions/barcode.actions";

interface CategoryOption {
  id: string;
  name: string;
  slug?: string;
  _count?: { products: number };
}

interface BarcodeLabelsManagerProps {
  initialVariants: LabelVariantItem[];
  categories: CategoryOption[];
  totalCount: number;
  totalProducts: number;
}

export function BarcodeLabelsManager({
  initialVariants,
  categories,
  totalCount,
  totalProducts,
}: BarcodeLabelsManagerProps) {
  const [variants, setVariants] = useState<LabelVariantItem[]>(initialVariants);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [selectedSize, setSelectedSize] = useState<LabelSize>("50x25");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [qtyMenuOpen, setQtyMenuOpen] = useState(false);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [printLabels, setPrintLabels] = useState<BarcodePrintLabel[]>([]);
  const [isGenerating, startGenerating] = useTransition();
  const [isLoadingPrint, setIsLoadingPrint] = useState(false);

  // Hardware Scanner Tester
  const [scannerInput, setScannerInput] = useState("");
  const [scanResult, setScanResult] = useState<any>(null);

  const headerCheckboxRef = useRef<HTMLInputElement>(null);

  // Client filtering
  const filteredVariants = variants.filter((v) => {
    const matchesCategory =
      selectedCategory === "all" ||
      v.categoryName === selectedCategory ||
      v.categorySlug === selectedCategory;
    const term = search.toLowerCase().trim();
    const matchesSearch =
      !term ||
      v.productName.toLowerCase().includes(term) ||
      v.sku.toLowerCase().includes(term) ||
      (v.barcode && v.barcode.toLowerCase().includes(term)) ||
      v.variantName.toLowerCase().includes(term);
    return matchesCategory && matchesSearch;
  });

  // Unique products among filtered variants
  const uniqueFilteredProducts = new Set(filteredVariants.map((v) => v.productId)).size;

  // Pagination calculation
  const totalFiltered = filteredVariants.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalFiltered);
  const pageVariants = filteredVariants.slice(startIndex, endIndex);

  // Selection counts
  const selectedCount = Object.keys(selectedIds).filter((id) => selectedIds[id]).length;
  const totalLabelsToPrint = Object.entries(selectedIds).reduce((acc, [id, selected]) => {
    if (!selected) return acc;
    return acc + (quantities[id] || 1);
  }, 0);

  // Page selection states
  const pageSelectedCount = pageVariants.filter((v) => selectedIds[v.id]).length;
  const isPageFullySelected = pageVariants.length > 0 && pageSelectedCount === pageVariants.length;
  const isPagePartiallySelected = pageSelectedCount > 0 && pageSelectedCount < pageVariants.length;
  const isAllFilteredSelected =
    totalFiltered > 0 && filteredVariants.every((v) => selectedIds[v.id]);

  // Sync indeterminate state on header checkbox
  useEffect(() => {
    if (headerCheckboxRef.current) {
      headerCheckboxRef.current.indeterminate = isPagePartiallySelected;
    }
  }, [isPagePartiallySelected]);

  // Escape key handler to close menus and modals
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (qtyMenuOpen) setQtyMenuOpen(false);
        if (previewOpen) setPreviewOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [qtyMenuOpen, previewOpen]);

  // Reset to page 1 on search or category filter change
  const handleSearchChange = (val: string) => {
    setSearch(val);
    setCurrentPage(1);
  };

  const handleCategoryChange = (val: string) => {
    setSelectedCategory(val);
    setCurrentPage(1);
  };

  // Header checkbox toggle (current page)
  const togglePageSelection = () => {
    if (isPageFullySelected) {
      // Deselect all on current page
      setSelectedIds((prev) => {
        const next = { ...prev };
        pageVariants.forEach((v) => {
          delete next[v.id];
        });
        return next;
      });
    } else {
      // Select all on current page
      setSelectedIds((prev) => {
        const next = { ...prev };
        pageVariants.forEach((v) => {
          next[v.id] = true;
        });
        return next;
      });
    }
  };

  // Select all filtered across all pages
  const handleSelectAllFiltered = () => {
    const updated: Record<string, boolean> = { ...selectedIds };
    filteredVariants.forEach((v) => {
      updated[v.id] = true;
    });
    setSelectedIds(updated);
    toast.success(`Selected all ${filteredVariants.length} filtered variants across all pages`);
  };

  // Clear all selections
  const handleClearSelection = () => {
    setSelectedIds({});
  };

  // Toggle single row selection
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = { ...prev };
      if (next[id]) {
        delete next[id];
      } else {
        next[id] = true;
      }
      return next;
    });
  };

  // Quantity change per variant
  const handleQuantityDelta = (id: string, delta: number) => {
    setQuantities((prev) => {
      const current = prev[id] || 1;
      const next = Math.max(1, current + delta);
      return { ...prev, [id]: next };
    });
  };

  const handleQuantityDirect = (id: string, val: number) => {
    const safeVal = Math.max(1, Math.min(500, val || 1));
    setQuantities((prev) => ({ ...prev, [id]: safeVal }));
  };

  // Set quantity for all selected variants
  const handleSetQuantityForSelected = (mode: 1 | 2 | 5 | "stock") => {
    const selectedKeys = Object.keys(selectedIds).filter((id) => selectedIds[id]);
    if (selectedKeys.length === 0) return;

    setQuantities((prev) => {
      const next = { ...prev };
      if (mode === "stock") {
        selectedKeys.forEach((id) => {
          const v = variants.find((item) => item.id === id);
          next[id] = Math.max(1, v?.availableQuantity || 1);
        });
      } else {
        selectedKeys.forEach((id) => {
          next[id] = mode;
        });
      }
      return next;
    });

    setQtyMenuOpen(false);
    toast.success(
      mode === "stock"
        ? `Matched label quantities to available stock for ${selectedKeys.length} variants`
        : `Set quantity to ${mode} for ${selectedKeys.length} selected variants`
    );
  };

  // Bulk Generate Missing Barcodes
  const handleBulkGenerate = () => {
    startGenerating(async () => {
      try {
        const res = await bulkGenerateBarcodesAction();
        toast.success(
          `Barcode Sync: ${res.generatedCount} generated, ${res.preservedCount} preserved, ${res.failedCount} errors.`
        );
      } catch (err: any) {
        toast.error(err?.message || "Failed to generate barcodes");
      }
    });
  };

  // Sheet Capacity for A4
  const targetSheetCapacity = selectedSize === "a4-30" ? 30 : selectedSize === "a4-24" ? 24 : null;

  const handleFillSheet = () => {
    if (!targetSheetCapacity) return;
    const activeSelected = Object.keys(selectedIds).filter((id) => selectedIds[id]);
    if (activeSelected.length === 0) {
      toast.error("Please select at least 1 variant first");
      return;
    }

    if (activeSelected.length === 1) {
      const targetId = activeSelected[0];
      setQuantities((prev) => ({ ...prev, [targetId]: targetSheetCapacity }));
    } else {
      const each = Math.max(1, Math.floor(targetSheetCapacity / activeSelected.length));
      const remainder = targetSheetCapacity - each * activeSelected.length;
      const newQ: Record<string, number> = {};
      activeSelected.forEach((id, idx) => {
        newQ[id] = each + (idx === 0 ? remainder : 0);
      });
      setQuantities((prev) => ({ ...prev, ...newQ }));
    }
    toast.success(`Set quantities to fill a full ${targetSheetCapacity}-label A4 sheet!`);
  };

  // Open Preview Modal
  const handleOpenPreview = async () => {
    const selections = Object.entries(selectedIds)
      .filter(([_, sel]) => sel)
      .map(([variantId]) => ({
        variantId,
        quantity: quantities[variantId] || 1,
      }));

    if (selections.length === 0) {
      toast.error("Please select at least one variant to preview or print.");
      return;
    }

    setIsLoadingPrint(true);
    try {
      const labels = await fetchBarcodePrintDataAction(selections, {
        barcodeHeight:
          selectedSize === "50x25"
            ? 50
            : selectedSize === "50x38"
            ? 75
            : selectedSize === "a4-24"
            ? 68
            : 52,
        moduleWidth: selectedSize === "50x25" ? 1.7 : 1.9,
      });
      setPrintLabels(labels);
      setPreviewOpen(true);
    } catch (err: any) {
      toast.error("Failed to load barcode preview.");
    } finally {
      setIsLoadingPrint(false);
    }
  };

  // Native Browser Print
  const handlePrint = () => {
    window.print();
  };

  // Scanner Test Handler
  const handleScanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scannerInput.trim()) return;

    try {
      const result = await lookupBarcodeAction(scannerInput);
      if (result) {
        setScanResult(result);
        toast.success(`Matched: ${result.productName} (${result.sku})`);
      } else {
        setScanResult({ error: `No product found matching "${scannerInput}"` });
        toast.error(`Barcode / SKU "${scannerInput}" not found`);
      }
    } catch (err: any) {
      toast.error("Scanner lookup error");
    } finally {
      setScannerInput("");
    }
  };

  // Flattened array for printable labels
  const flattenedPrintItems: BarcodePrintLabel[] = [];
  printLabels.forEach((label) => {
    const count = label.quantity || 1;
    for (let i = 0; i < count; i++) {
      flattenedPrintItems.push(label);
    }
  });

  return (
    <div className="space-y-3 w-full min-w-0">
      {/* Print-Only Stylesheet for Thermal & A4 Formats */}
      <style jsx global>{`
        @media print {
          @page {
            size: ${selectedSize === "50x25" ? "50mm 25mm" : selectedSize === "50x38" ? "50mm 38mm" : "A4 portrait"};
            margin: 0;
          }
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          body * {
            visibility: hidden;
          }
          #barcode-print-canvas, #barcode-print-canvas * {
            visibility: visible;
          }
          #barcode-print-canvas {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: ${selectedSize.startsWith("a4") ? "210mm" : "auto"} !important;
            max-width: ${selectedSize.startsWith("a4") ? "210mm" : "none"} !important;
            min-height: ${selectedSize.startsWith("a4") ? "297mm" : "auto"} !important;
            margin: 0 auto !important;
            padding: ${selectedSize.startsWith("a4") ? "6mm 4mm" : "0"} !important;
            box-sizing: border-box !important;
            background: white !important;
            border: none !important;
            box-shadow: none !important;
          }
        }
      `}</style>

      {/* 1. Responsive Toolbar: Search, Category Filter, Sync Missing Barcodes */}
      <div className="bg-white rounded-2xl border border-[#EAE4DC] p-3 sm:p-3.5 shadow-2xs">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 min-w-0">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#888] pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search products by name, SKU, or barcode..."
              className="w-full pl-9 pr-8 py-2 bg-[#FAF8F5] border border-[#EAE4DC] rounded-xl text-xs text-[#202321] placeholder:text-[#999] outline-none focus:ring-1 focus:ring-[#B38B45] focus:border-[#B38B45] transition-all"
            />
            {search && (
              <button
                type="button"
                onClick={() => handleSearchChange("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-[#888] hover:text-[#202321] rounded"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Category Dropdown & Sync Button */}
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0">
            {/* Category Filter */}
            <select
              value={selectedCategory}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="px-3 py-2 bg-[#FAF8F5] border border-[#EAE4DC] rounded-xl text-xs font-medium text-[#202321] hover:bg-[#F3EBD8]/40 outline-none focus:ring-1 focus:ring-[#B38B45] cursor-pointer transition-colors"
            >
              <option value="all">All Categories ({categories.length})</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name} {c._count?.products ? `(${c._count.products} products)` : ""}
                </option>
              ))}
            </select>

            {/* Sync Missing Barcodes Action Button */}
            <button
              type="button"
              onClick={handleBulkGenerate}
              disabled={isGenerating}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#FAF8F5] hover:bg-[#FAF4E7] text-[#202321] border border-[#EAE4DC] rounded-xl text-xs font-semibold transition-colors disabled:opacity-50 shrink-0 shadow-2xs"
              title="Automatically generates unique Code 128 barcodes for any products without one, while strictly preserving existing valid barcodes"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#B38B45]" />
              <span>{isGenerating ? "Syncing..." : "Sync Missing Barcodes"}</span>
            </button>
          </div>
        </div>

        {/* Count and Category Status Bar */}
        <div className="flex items-center justify-between text-xs text-[#666] pt-2.5 mt-2.5 border-t border-[#EAE4DC]/60 px-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-[#202321]">
              Showing{" "}
              <strong className="text-[#202321] font-semibold">{totalFiltered}</strong> sellable{" "}
              {totalFiltered === 1 ? "variant" : "variants"} ({uniqueFilteredProducts} products)
            </span>
            {selectedCategory !== "all" && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#FAF4E7] text-[#B38B45] border border-[#EFE7D5]">
                Category: {selectedCategory}
              </span>
            )}
          </div>
          <span className="hidden sm:inline text-[11px] text-[#888]">
            Catalog: {totalCount} total variants across {totalProducts} products
          </span>
        </div>
      </div>

      {/* 2. Sub-Toolbar: Selection Controls & Set Quantity */}
      <div className="flex items-center justify-between bg-white rounded-xl border border-[#EAE4DC] px-3.5 py-2 text-xs shadow-2xs">
        <div className="flex items-center gap-3">
          <span className="font-medium text-[#202321]">
            {selectedCount > 0 ? (
              <>
                <strong className="text-[#B38B45]">{selectedCount}</strong> of {totalFiltered} selected
                <span className="text-[#888] font-normal ml-1">({totalLabelsToPrint} labels)</span>
              </>
            ) : (
              "No variants selected"
            )}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Set Quantity for Selected Dropdown */}
          {selectedCount > 0 && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setQtyMenuOpen(!qtyMenuOpen)}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#FAF8F5] hover:bg-[#FAF4E7] border border-[#EAE4DC] rounded-lg text-xs font-medium text-[#202321] transition-colors"
              >
                <span>Set Qty for Selected</span>
                <ChevronDown className="w-3 h-3 text-[#777]" />
              </button>

              {qtyMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setQtyMenuOpen(false)}
                  />
                  <div className="absolute right-0 top-full mt-1 w-44 bg-white border border-[#EAE4DC] rounded-xl shadow-lg z-30 py-1 text-xs">
                    <button
                      type="button"
                      onClick={() => handleSetQuantityForSelected(1)}
                      className="w-full text-left px-3 py-1.5 hover:bg-[#FAF4E7] text-[#202321] transition-colors"
                    >
                      Set to 1 label each
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetQuantityForSelected(2)}
                      className="w-full text-left px-3 py-1.5 hover:bg-[#FAF4E7] text-[#202321] transition-colors"
                    >
                      Set to 2 labels each
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetQuantityForSelected(5)}
                      className="w-full text-left px-3 py-1.5 hover:bg-[#FAF4E7] text-[#202321] transition-colors"
                    >
                      Set to 5 labels each
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetQuantityForSelected("stock")}
                      className="w-full text-left px-3 py-1.5 hover:bg-[#FAF4E7] text-[#202321] transition-colors border-t border-[#EAE4DC]/60"
                    >
                      Match available stock
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Clear Selection Button */}
          {selectedCount > 0 && (
            <button
              type="button"
              onClick={handleClearSelection}
              className="text-xs text-[#888] hover:text-[#202321] underline transition-colors"
            >
              Clear Selection
            </button>
          )}
        </div>
      </div>

      {/* Select-All Banner (when page is selected vs all filtered) */}
      {isPageFullySelected && totalFiltered > pageVariants.length && !isAllFilteredSelected && (
        <div className="bg-[#FAF4E7] border border-[#EFE7D5] rounded-xl px-4 py-2 text-xs text-[#202321] flex items-center justify-between shadow-2xs">
          <span>
            All <strong>{pageVariants.length}</strong> variants on this page are selected.
          </span>
          <button
            type="button"
            onClick={handleSelectAllFiltered}
            className="font-semibold text-[#B38B45] hover:text-[#8C6826] underline ml-2"
          >
            Select all {totalFiltered} filtered variants across all pages
          </button>
        </div>
      )}

      {isAllFilteredSelected && totalFiltered > pageVariants.length && (
        <div className="bg-[#FAF4E7] border border-[#EFE7D5] rounded-xl px-4 py-2 text-xs text-[#202321] flex items-center justify-between shadow-2xs">
          <span>
            All <strong>{totalFiltered}</strong> filtered variants across all pages are selected.
          </span>
          <button
            type="button"
            onClick={handleClearSelection}
            className="font-semibold text-[#888] hover:text-[#202321] underline ml-2"
          >
            Clear selection
          </button>
        </div>
      )}

      {/* 3. Main Product Variants Table */}
      <div className="bg-white rounded-2xl border border-[#EAE4DC] overflow-hidden shadow-2xs">
        <div className="overflow-x-auto max-h-[calc(100vh-320px)] scrollbar-thin">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[#FAF8F5] text-[#555] border-b border-[#EAE4DC] sticky top-0 z-10 font-medium">
              <tr>
                {/* 1. Selection Checkbox */}
                <th className="py-2.5 px-3 w-10 text-center">
                  <input
                    ref={headerCheckboxRef}
                    type="checkbox"
                    checked={isPageFullySelected}
                    onChange={togglePageSelection}
                    className="w-4 h-4 rounded border-[#D0C7B8] text-[#202321] focus:ring-[#B38B45] cursor-pointer accent-[#202321]"
                    title={
                      isPageFullySelected
                        ? "Deselect this page"
                        : "Select all variants on this page"
                    }
                  />
                </th>

                {/* 2. Product Name, Category & Variant */}
                <th className="py-2.5 px-3 min-w-[240px]">Product</th>

                {/* 3. Combined SKU / Barcode */}
                <th className="py-2.5 px-3 min-w-[140px]">SKU / Barcode</th>

                {/* 4. Selling Price / MRP */}
                <th className="py-2.5 px-3 text-right min-w-[110px]">Price / MRP</th>

                {/* 5. Stock */}
                <th className="py-2.5 px-3 text-center w-20">Stock</th>

                {/* 6. Label Qty */}
                <th className="py-2.5 px-3 text-center w-32">Label Qty</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE4DC]/60">
              {pageVariants.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#888]">
                    <Package className="w-8 h-8 mx-auto mb-2 text-[#CCC]" />
                    <p className="font-semibold text-sm text-[#202321]">No variants match your search</p>
                    <p className="text-xs text-[#777] mt-0.5">Try adjusting your search query or category filter</p>
                  </td>
                </tr>
              ) : (
                pageVariants.map((v) => {
                  const isSelected = !!selectedIds[v.id];
                  const qty = quantities[v.id] || 1;

                  return (
                    <tr
                      key={v.id}
                      onClick={() => toggleSelect(v.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-[#FAF4E7]/80 hover:bg-[#FAF4E7] border-l-2 border-l-[#B38B45]"
                          : "hover:bg-[#FAF6EE]/50"
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="py-2.5 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(v.id)}
                          className="w-4 h-4 rounded border-[#D0C7B8] text-[#202321] focus:ring-[#B38B45] cursor-pointer accent-[#202321]"
                        />
                      </td>

                      {/* Product Thumbnail + Name + Category & Variant */}
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2.5">
                          {/* 36x36 Thumbnail */}
                          <div className="relative w-9 h-9 rounded-lg bg-[#FAF8F5] border border-[#EAE4DC] overflow-hidden shrink-0 flex items-center justify-center">
                            {v.imageUrl && v.imageUrl.trim() !== "" ? (
                              <Image
                                src={v.imageUrl}
                                alt={v.productName}
                                fill
                                className="object-contain p-0.5"
                                sizes="36px"
                              />
                            ) : (
                              <Package className="w-4 h-4 text-[#BBB]" />
                            )}
                          </div>

                          <div className="min-w-0">
                            {/* Product Name (Max 2 lines) */}
                            <div
                              className="font-semibold text-xs text-[#202321] line-clamp-2 leading-tight"
                              title={v.productName}
                            >
                              {v.productName}
                            </div>

                            {/* Category & Variant option */}
                            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                              <span className="text-[10px] font-semibold text-[#B38B45] uppercase tracking-wider">
                                {v.categoryName}
                              </span>
                              <span className="text-[10px] text-[#666] bg-[#F5F2EB] px-1.5 py-0.2 rounded font-medium">
                                {v.variantName}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Combined SKU & Barcode */}
                      <td className="py-2.5 px-3">
                        <div className="font-mono text-xs font-bold text-[#202321]">
                          {v.sku}
                        </div>
                        <div className="font-mono text-[10px] text-[#666] flex items-center gap-1 mt-0.5">
                          <Barcode className="w-3 h-3 text-[#B38B45]" />
                          {v.barcode ? (
                            <span>{v.barcode}</span>
                          ) : (
                            <span className="text-amber-700 bg-amber-50 border border-amber-200 px-1 py-0.2 rounded text-[9px] font-sans font-medium">
                              Missing Barcode
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Selling Price / MRP (Right-aligned) */}
                      <td className="py-2.5 px-3 text-right">
                        <div className="font-mono text-xs font-bold text-[#202321]">
                          ₹{v.sellingPrice}
                        </div>
                        {v.mrp && v.mrp > v.sellingPrice && (
                          <div className="font-mono text-[10px] text-[#888] line-through mt-0.5">
                            ₹{v.mrp}
                          </div>
                        )}
                      </td>

                      {/* Stock (Centered) */}
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            v.availableQuantity > 5
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : v.availableQuantity > 0
                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                              : "bg-rose-50 text-rose-700 border border-rose-200"
                          }`}
                        >
                          {v.availableQuantity}
                        </span>
                      </td>

                      {/* Label Quantity (Centered inline controls + direct entry) */}
                      <td className="py-2.5 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center rounded-lg border border-[#EAE4DC] bg-[#FAF8F5] shadow-2xs">
                          <button
                            type="button"
                            onClick={() => handleQuantityDelta(v.id, -1)}
                            className="p-1 hover:bg-[#FAF4E7] text-[#666] hover:text-[#202321] rounded-l-md transition-colors"
                            title="Decrease quantity"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <input
                            type="number"
                            min={1}
                            max={500}
                            value={qty}
                            onChange={(e) => handleQuantityDirect(v.id, parseInt(e.target.value, 10))}
                            className="w-10 text-center text-xs font-semibold bg-transparent border-0 outline-none p-0 text-[#202321] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleQuantityDelta(v.id, 1)}
                            className="p-1 hover:bg-[#FAF4E7] text-[#666] hover:text-[#202321] rounded-r-md transition-colors"
                            title="Increase quantity"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-3 bg-[#FAF8F5] border-t border-[#EAE4DC] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#666]">
          <div className="flex items-center gap-2">
            <span>
              Showing {startIndex + 1}–{endIndex} of {totalFiltered} variants
            </span>
            <span className="text-[#CCC]">•</span>
            <span>
              Rows per page:
            </span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-white border border-[#EAE4DC] rounded-md px-1.5 py-0.5 text-xs text-[#202321] cursor-pointer"
            >
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="mr-1 text-[11px] text-[#888]">
              Page {safeCurrentPage} of {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={safeCurrentPage <= 1}
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg text-xs font-medium border border-[#EAE4DC] bg-white hover:bg-[#FAF6EE] text-[#202321] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={safeCurrentPage >= totalPages}
              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg text-xs font-medium border border-[#EAE4DC] bg-white hover:bg-[#FAF6EE] text-[#202321] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 4. Sticky Bottom Action Bar: Label Format, Counts, Preview & Print */}
      <div className="sticky bottom-0 z-20 bg-white/95 backdrop-blur-md border border-[#EAE4DC] rounded-2xl p-3 sm:px-4 shadow-lg flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Label Size Selector */}
        <div className="flex items-center gap-2 flex-wrap text-xs">
          <span className="text-[#777] font-medium flex items-center gap-1 shrink-0">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#B38B45]" />
            Format:
          </span>
          <div className="inline-flex rounded-xl border border-[#EAE4DC] p-0.5 bg-[#FAF8F5]">
            <button
              type="button"
              onClick={() => setSelectedSize("50x25")}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                selectedSize === "50x25"
                  ? "bg-[#202321] text-white shadow-xs"
                  : "text-[#666] hover:text-[#202321]"
              }`}
            >
              50 × 25 mm (Thermal)
            </button>
            <button
              type="button"
              onClick={() => setSelectedSize("50x38")}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                selectedSize === "50x38"
                  ? "bg-[#202321] text-white shadow-xs"
                  : "text-[#666] hover:text-[#202321]"
              }`}
            >
              50 × 38 mm (Standard)
            </button>
            <button
              type="button"
              onClick={() => setSelectedSize("a4-24")}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                selectedSize === "a4-24"
                  ? "bg-[#202321] text-white shadow-xs"
                  : "text-[#666] hover:text-[#202321]"
              }`}
            >
              A4 (24 Labels)
            </button>
            <button
              type="button"
              onClick={() => setSelectedSize("a4-30")}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                selectedSize === "a4-30"
                  ? "bg-[#202321] text-white shadow-xs"
                  : "text-[#666] hover:text-[#202321]"
              }`}
            >
              A4 (30 Labels)
            </button>
          </div>
        </div>

        {/* Fill Sheet & Print Actions */}
        <div className="flex items-center gap-3 shrink-0">
          {targetSheetCapacity && selectedCount > 0 && (
            <button
              type="button"
              onClick={handleFillSheet}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FAF4E7] text-[#202321] hover:bg-[#F3EBD8] border border-[#EFE7D5] rounded-xl text-xs font-semibold transition-colors shadow-2xs"
              title={`Automatically sets quantities to fill a full ${targetSheetCapacity}-label A4 sheet`}
            >
              <Sparkles className="w-3.5 h-3.5 text-[#B38B45]" />
              Fill Sheet ({targetSheetCapacity})
            </button>
          )}

          <div className="text-xs text-[#666]">
            <strong className="text-[#202321] font-bold">{selectedCount}</strong> variants ({totalLabelsToPrint} labels)
          </div>

          <div className="relative group">
            <button
              type="button"
              onClick={handleOpenPreview}
              disabled={selectedCount === 0 || isLoadingPrint}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#202321] text-white rounded-xl text-xs font-semibold hover:bg-[#333] transition-colors shadow-xs disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Printer className="w-3.5 h-3.5 text-[#B38B45]" />
              <span>{isLoadingPrint ? "Preparing..." : "Preview & Print"}</span>
            </button>

            {selectedCount === 0 && (
              <div className="absolute right-0 bottom-full mb-1.5 hidden group-hover:block bg-[#202321] text-white text-[11px] rounded-lg py-1 px-2.5 whitespace-nowrap shadow-md pointer-events-none">
                Select at least 1 product variant to print labels
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 5. Hardware Scanner & Wedge Verification Card */}
      <div className="bg-white rounded-2xl border border-[#EAE4DC] p-4 shadow-2xs">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2">
            <Barcode className="w-4 h-4 text-[#B38B45]" />
            <h3 className="font-heading font-semibold text-xs text-[#202321]">
              Hardware Scanner & Wedge Verification
            </h3>
          </div>
          <span className="text-[11px] text-[#888]">
            Test USB or Bluetooth laser/CCD barcode readers
          </span>
        </div>

        <form onSubmit={handleScanSubmit} className="flex gap-2 max-w-lg">
          <input
            type="text"
            value={scannerInput}
            onChange={(e) => setScannerInput(e.target.value)}
            placeholder="Scan or type barcode here and press Enter..."
            className="flex-1 px-3 py-1.5 bg-[#FAF8F5] border border-[#EAE4DC] rounded-xl text-xs font-mono text-[#202321] outline-none focus:ring-1 focus:ring-[#B38B45]"
          />
          <button
            type="submit"
            className="px-3.5 py-1.5 bg-[#FAF8F5] hover:bg-[#FAF4E7] text-[#202321] border border-[#EAE4DC] rounded-xl text-xs font-semibold shadow-2xs transition-colors"
          >
            Verify
          </button>
        </form>

        {scanResult && (
          <div className="mt-2.5 p-2.5 bg-[#FAF8F5] border border-[#EAE4DC] rounded-xl text-xs">
            {scanResult.error ? (
              <div className="text-rose-700 font-medium">
                {scanResult.error}
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-bold text-[#202321]">{scanResult.productName}</span>
                  <span className="text-[#666] ml-2">({scanResult.variantName})</span>
                  <div className="text-[11px] font-mono text-[#777] mt-0.5">
                    SKU: {scanResult.sku} • Barcode: {scanResult.barcode} • Stock: {scanResult.availableQuantity}
                  </div>
                </div>
                <div className="text-right font-bold text-[#202321] text-xs font-mono">
                  ₹{scanResult.sellingPrice}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 6. Print Preview & Native Print Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#EAE4DC] shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-slide-up-fade">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-[#EAE4DC] flex items-center justify-between bg-[#FAF8F5]">
              <div className="flex items-center gap-2.5">
                <Printer className="w-5 h-5 text-[#B38B45]" />
                <div>
                  <h3 className="font-heading font-semibold text-base text-[#202321]">
                    Barcode Label Print Preview
                  </h3>
                  <p className="text-[11px] text-[#777]">
                    Layout: {selectedSize === "50x25" ? "50 × 25 mm Thermal Roll" : selectedSize === "50x38" ? "50 × 38 mm Standard Thermal" : selectedSize === "a4-30" ? "A4 Multi-Sticker Sheet (30-up Grid)" : "A4 Multi-Sticker Sheet (24-up Grid)"} • {flattenedPrintItems.length} Total Labels ({selectedSize.startsWith("a4") ? `${Math.ceil(flattenedPrintItems.length / (targetSheetCapacity || 24))} sheet(s)` : `${flattenedPrintItems.length} labels`})
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {targetSheetCapacity && flattenedPrintItems.length < targetSheetCapacity && (
                  <button
                    type="button"
                    onClick={handleFillSheet}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FAF4E7] text-[#202321] hover:bg-[#F3EBD8] border border-[#EFE7D5] rounded-xl text-xs font-semibold transition-colors shadow-2xs"
                    title={`Fill all ${targetSheetCapacity} slots on this A4 sticker sheet`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#B38B45]" />
                    Fill Full Sheet ({targetSheetCapacity})
                  </button>
                )}
                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#202321] text-white rounded-xl text-xs font-semibold hover:bg-[#333] shadow-xs transition-colors"
                >
                  <Printer className="w-3.5 h-3.5 text-[#B38B45]" />
                  <span>Print / PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  className="p-1.5 rounded-lg text-[#666] hover:bg-[#FAF4E7] hover:text-[#202321] transition-colors"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Scrollable Body: Live Rendered Labels */}
            <div className="p-6 overflow-auto flex-1 bg-neutral-100/70 flex justify-center">
              <div
                id="barcode-print-canvas"
                className={`bg-white shadow-md border border-neutral-200 rounded-lg ${
                  selectedSize.startsWith("a4")
                    ? "grid grid-cols-3 gap-x-[2mm] gap-y-[1.5mm] w-[210mm] max-w-[210mm] min-h-[297mm] p-[6mm_4mm] box-border mx-auto overflow-hidden"
                    : "flex flex-wrap gap-4 items-center justify-center p-6"
                }`}
              >
                {flattenedPrintItems.map((item, idx) => (
                  <BarcodeLabel
                    key={`${item.variantId}-${idx}`}
                    label={item}
                    size={selectedSize}
                  />
                ))}

                {/* Empty sticker placeholders so the user sees the complete 24 or 30 slot grid */}
                {targetSheetCapacity && flattenedPrintItems.length < targetSheetCapacity && (
                  Array.from({ length: targetSheetCapacity - flattenedPrintItems.length }).map((_, emptyIdx) => {
                    const slotNum = flattenedPrintItems.length + emptyIdx + 1;
                    return (
                      <div
                        key={`empty-slot-${emptyIdx}`}
                        className={`border border-dashed border-neutral-300 rounded-xs p-1.5 flex flex-col items-center justify-center text-neutral-400 text-[9px] print:hidden w-full max-w-full box-border ${
                          selectedSize === "a4-30" ? "h-[27mm]" : "h-[34mm]"
                        }`}
                      >
                        <span className="font-semibold text-neutral-400">Slot #{slotNum}</span>
                        <span className="text-[7.5px] text-neutral-300">Empty Sticker</span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3 border-t border-[#EAE4DC] flex items-center justify-between text-xs text-[#666] bg-[#FAF8F5]">
              <span>
                Tip: Set printer margins to &ldquo;None&rdquo; and scale to &ldquo;100% (Actual Size)&rdquo; in the print dialog. Choose &ldquo;Save as PDF&rdquo; to download.
              </span>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="px-3 py-1.5 rounded-lg text-[#202321] hover:bg-[#FAF4E7]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
