"use client";

import { useState, useTransition } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  SlidersHorizontal,
  X,
  Search,
  Check,
  ChevronDown,
  RotateCcw,
  Sparkles,
} from "lucide-react";

interface CategoryOption {
  id: string;
  name: string;
  slug: string;
  productCount: number;
}

interface CatalogFilterBarProps {
  categories: CategoryOption[];
  totalResults: number;
  currentCount: number;
}

const PRICE_RANGES = [
  { label: "All Prices", min: undefined, max: undefined },
  { label: "Under ₹100", min: undefined, max: 100 },
  { label: "₹100 – ₹299", min: 100, max: 299 },
  { label: "₹300 – ₹499", min: 300, max: 499 },
  { label: "₹500 & Above", min: 500, max: undefined },
];

const AGE_GROUPS = ["All Ages", "0-2 Years", "3-5 Years", "6-8 Years", "9+ Years"];

export function CatalogFilterBar({
  categories,
  totalResults,
  currentCount,
}: CatalogFilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  // Active filter values from URL
  const activeCategory = searchParams.get("category") || "";
  const activeSearch = searchParams.get("search") || searchParams.get("q") || "";
  const activeAge = searchParams.get("age") || "";
  const activeInStock = searchParams.get("inStock") === "true";
  const activeSort = searchParams.get("sort") || "newest";
  const activeMinPrice = searchParams.get("minPrice");
  const activeMaxPrice = searchParams.get("maxPrice");

  const [searchInput, setSearchInput] = useState(activeSearch);

  // Helper to update query params without losing others
  const updateParams = (updates: Record<string, string | undefined | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    // Normalize legacy ?q= parameter to ?search= when updating filters
    if ("search" in updates || params.has("q")) {
      const legacyQ = params.get("q");
      params.delete("q");
      if (!("search" in updates) && legacyQ && !params.has("search")) {
        params.set("search", legacyQ);
      }
    }
    // Reset to page 1 on filter change unless updating page itself
    if (!updates.page) {
      params.delete("page");
    }

    Object.entries(updates).forEach(([key, value]) => {
      if (value === undefined || value === null || value === "" || value === "All Ages") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams({ search: searchInput.trim() || undefined });
  };

  const handleCategorySelect = (slug: string) => {
    updateParams({ category: slug === activeCategory ? undefined : slug });
  };

  const handlePriceSelect = (min?: number, max?: number) => {
    updateParams({
      minPrice: min !== undefined ? String(min) : undefined,
      maxPrice: max !== undefined ? String(max) : undefined,
    });
  };

  const handleAgeSelect = (age: string) => {
    updateParams({ age: age === activeAge || age === "All Ages" ? undefined : age });
  };

  const handleInStockToggle = (checked: boolean) => {
    updateParams({ inStock: checked ? "true" : undefined });
  };

  const handleSortChange = (sort: string) => {
    updateParams({ sort });
  };

  const clearAllFilters = () => {
    setSearchInput("");
    router.push(pathname, { scroll: false });
  };

  // Determine active price label
  const currentPriceRange = PRICE_RANGES.find((r) => {
    const minMatch = r.min !== undefined ? String(r.min) === activeMinPrice : !activeMinPrice;
    const maxMatch = r.max !== undefined ? String(r.max) === activeMaxPrice : !activeMaxPrice;
    return minMatch && maxMatch;
  });

  // Count how many filters are active
  const activeFilterCount =
    (activeCategory ? 1 : 0) +
    (activeSearch ? 1 : 0) +
    (activeAge && activeAge !== "All Ages" ? 1 : 0) +
    (activeInStock ? 1 : 0) +
    (activeMinPrice || activeMaxPrice ? 1 : 0);

  const activeCategoryName = categories.find((c) => c.slug === activeCategory)?.name;

  return (
    <div className="space-y-2.5 mb-5">
      {/* Category Pills Strip (wraps cleanly on tablet/desktop, scrolls on mobile) */}
      <div className="flex items-center gap-1.5 overflow-x-auto sm:flex-wrap pb-0.5 scrollbar-hide">
        <button
          onClick={() => updateParams({ category: undefined })}
          className={`relative px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            !activeCategory
              ? "text-white"
              : "bg-white text-slate-700 border border-[#EAE4DC] hover:border-[#B38B45]"
          }`}
        >
          {!activeCategory && (
            <motion.span
              layoutId="shopActiveCategoryPill"
              transition={{ type: "spring", stiffness: 380, damping: 32 }}
              className="absolute inset-0 rounded-full bg-[#202321] -z-0"
            />
          )}
          <span className="relative z-10">All</span>
        </button>
        {categories.map((c) => {
          const isSelected = activeCategory === c.slug;
          return (
            <button
              key={c.id}
              onClick={() => handleCategorySelect(c.slug)}
              className={`relative px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                isSelected
                  ? "text-white"
                  : "bg-white text-slate-700 border border-[#EAE4DC] hover:border-[#B38B45]"
              }`}
            >
              {isSelected && (
                <motion.span
                  layoutId="shopActiveCategoryPill"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-[#202321] -z-0"
                />
              )}
              <span className="relative z-10">{c.name}</span>
            </button>
          );
        })}
      </div>

      {/* Main Compact Filter Toolbar */}
      <div className="bg-white rounded-xl border border-[#EAE4DC] p-2 sm:px-3 sm:py-2 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-2">
        {/* Left: Search inside catalog */}
        <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-xs">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search products..."
            className="w-full h-8 bg-[#FAF8F5] border border-[#EAE4DC] rounded-lg pl-8 pr-7 text-xs text-[#202321] placeholder:text-slate-400 outline-none focus:border-[#B38B45]"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                updateParams({ search: undefined });
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </form>

        {/* Right Controls (Filters & Sorting) */}
        <div className="flex items-center justify-between md:justify-end gap-2 flex-wrap">
          {/* Mobile Filter Drawer Trigger */}
          <button
            type="button"
            onClick={() => setIsMobileDrawerOpen(true)}
            className="lg:hidden inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5] text-xs font-semibold text-[#202321] hover:bg-white transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#B38B45]" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-[#202321] text-white text-[10px] flex items-center justify-center font-bold">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* Desktop Filter Dropdowns */}
          <div className="hidden lg:flex items-center gap-2">
            <select
              value={currentPriceRange?.label || "All Prices"}
              onChange={(e) => {
                const found = PRICE_RANGES.find((r) => r.label === e.target.value);
                handlePriceSelect(found?.min, found?.max);
              }}
              className="h-8 bg-[#FAF8F5] border border-[#EAE4DC] rounded-lg px-2.5 text-xs font-medium text-[#202321] outline-none cursor-pointer hover:border-[#B38B45]"
            >
              {PRICE_RANGES.map((r) => (
                <option key={r.label} value={r.label}>
                  {r.label}
                </option>
              ))}
            </select>

            <select
              value={activeAge || "All Ages"}
              onChange={(e) => handleAgeSelect(e.target.value)}
              className="h-8 bg-[#FAF8F5] border border-[#EAE4DC] rounded-lg px-2.5 text-xs font-medium text-[#202321] outline-none cursor-pointer hover:border-[#B38B45]"
            >
              {AGE_GROUPS.map((age) => (
                <option key={age} value={age}>
                  {age === "All Ages" ? "All Ages" : `Age: ${age}`}
                </option>
              ))}
            </select>

            <label className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-[#FAF8F5] border border-[#EAE4DC] text-xs font-medium text-[#202321] cursor-pointer hover:border-[#B38B45] select-none">
              <input
                type="checkbox"
                checked={activeInStock}
                onChange={(e) => handleInStockToggle(e.target.checked)}
                className="w-3.5 h-3.5 rounded text-[#202321] focus:ring-[#B38B45]"
              />
              <span>In Stock</span>
            </label>
          </div>

          {/* Sort By Dropdown */}
          <div className="flex items-center gap-1.5 ml-auto md:ml-0">
            <select
              value={activeSort}
              onChange={(e) => handleSortChange(e.target.value)}
              aria-label="Sort products"
              className="h-8 bg-[#FAF8F5] border border-[#EAE4DC] rounded-lg px-2.5 text-xs font-semibold text-[#202321] outline-none cursor-pointer hover:border-[#B38B45]"
            >
              <option value="newest">Sort: Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="popular">Most Popular</option>
            </select>
          </div>
        </div>
      </div>

      {/* Active Filter Chips (Only rendered when filters are active) */}
      {activeFilterCount > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap text-xs pt-0.5">
          {activeCategoryName && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white border border-[#EAE4DC] text-[11px] font-medium text-[#202321]">
              {activeCategoryName}
              <button
                onClick={() => updateParams({ category: undefined })}
                className="text-slate-400 hover:text-slate-700"
                aria-label="Remove category filter"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {activeSearch && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white border border-[#EAE4DC] text-[11px] font-medium text-[#202321]">
              &ldquo;{activeSearch}&rdquo;
              <button
                onClick={() => {
                  setSearchInput("");
                  updateParams({ search: undefined });
                }}
                className="text-slate-400 hover:text-slate-700"
                aria-label="Remove search filter"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {(activeMinPrice || activeMaxPrice) && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white border border-[#EAE4DC] text-[11px] font-medium text-[#202321]">
              {currentPriceRange?.label || `₹${activeMinPrice || 0}–₹${activeMaxPrice || "+"}`}
              <button
                onClick={() => handlePriceSelect(undefined, undefined)}
                className="text-slate-400 hover:text-slate-700"
                aria-label="Remove price filter"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {activeAge && activeAge !== "All Ages" && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white border border-[#EAE4DC] text-[11px] font-medium text-[#202321]">
              Age: {activeAge}
              <button
                onClick={() => handleAgeSelect("All Ages")}
                className="text-slate-400 hover:text-slate-700"
                aria-label="Remove age filter"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          {activeInStock && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white border border-[#EAE4DC] text-[11px] font-medium text-[#202321]">
              In Stock
              <button
                onClick={() => handleInStockToggle(false)}
                className="text-slate-400 hover:text-slate-700"
                aria-label="Remove stock filter"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          )}

          <button
            onClick={clearAllFilters}
            className="text-[11px] text-[#8b3e55] hover:underline font-semibold ml-1 cursor-pointer"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Mobile Filter Drawer Modal */}
      {isMobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs animate-in fade-in"
            onClick={() => setIsMobileDrawerOpen(false)}
          />
          <div className="relative bg-white w-full max-w-xs h-full p-6 shadow-2xl flex flex-col justify-between overflow-y-auto z-10 animate-in slide-in-from-right">
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-[#EAE4DC] pb-4">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-[#B38B45]" />
                  <h3 className="font-heading text-lg font-bold text-[#202321]">Filters</h3>
                </div>
                <button
                  onClick={() => setIsMobileDrawerOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Categories */}
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                  Category
                </span>
                <div className="space-y-1">
                  <button
                    onClick={() => handleCategorySelect("")}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between ${
                      !activeCategory ? "bg-[#202321] text-white" : "hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <span>All Collections</span>
                    <span>{totalResults}</span>
                  </button>
                  {categories.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => handleCategorySelect(c.slug)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between ${
                        activeCategory === c.slug
                          ? "bg-[#202321] text-white"
                          : "hover:bg-slate-50 text-slate-700"
                      }`}
                    >
                      <span>{c.name}</span>
                      <span className="text-[11px] opacity-70">({c.productCount})</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Range */}
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                  Price Range
                </span>
                <div className="space-y-1">
                  {PRICE_RANGES.map((r) => {
                    const isSelected = currentPriceRange?.label === r.label;
                    return (
                      <button
                        key={r.label}
                        onClick={() => handlePriceSelect(r.min, r.max)}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between ${
                          isSelected ? "bg-[#FAF6EE] text-[#460329] font-bold" : "text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <span>{r.label}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#460329]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Toy Age Filter */}
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                  Target Age Group
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {AGE_GROUPS.map((age) => {
                    const isSelected = activeAge === age || (!activeAge && age === "All Ages");
                    return (
                      <button
                        key={age}
                        onClick={() => handleAgeSelect(age)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium text-center border ${
                          isSelected
                            ? "border-[#202321] bg-[#202321] text-white font-bold"
                            : "border-[#EAE4DC] text-slate-700 bg-white"
                        }`}
                      >
                        {age}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Availability */}
              <div className="space-y-2 pt-2 border-t border-[#EAE4DC]">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeInStock}
                    onChange={(e) => handleInStockToggle(e.target.checked)}
                    className="w-4 h-4 rounded text-[#202321] focus:ring-[#B38B45]"
                  />
                  <span>Show In-Stock Items Only</span>
                </label>
              </div>
            </div>

            {/* Bottom Drawer Actions */}
            <div className="pt-6 border-t border-[#EAE4DC] flex items-center gap-2">
              <button
                onClick={clearAllFilters}
                className="flex-1 py-2.5 rounded-xl border border-[#EAE4DC] text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Reset
              </button>
              <button
                onClick={() => setIsMobileDrawerOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-[#202321] text-white text-xs font-bold hover:bg-black"
              >
                Show Results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

