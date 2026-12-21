"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  SlidersHorizontal,
  RotateCcw,
} from "lucide-react";
import { ManageCategoriesModal } from "./ManageCategoriesModal";

export interface CategoryOption {
  id: string;
  name: string;
  _count?: { products: number };
}

interface ProductCatalogToolbarProps {
  categories: CategoryOption[];
  totalProductCount: number;
  currentView: "grid" | "table";
}

export function ProductCatalogToolbar({
  categories,
  totalProductCount,
  currentView,
}: ProductCatalogToolbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentSearch = searchParams.get("search") || "";
  const [searchValue, setSearchValue] = useState(currentSearch);
  const lastPushedSearchRef = useRef(currentSearch);

  useEffect(() => {
    if (currentSearch !== lastPushedSearchRef.current) {
      lastPushedSearchRef.current = currentSearch;
      setSearchValue(currentSearch);
    }
  }, [currentSearch]);

  useEffect(() => {
    return () => {
      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current);
      }
    };
  }, []);
  const currentCategory = searchParams.get("categoryId") || "";
  const currentStatus = searchParams.get("status") || "all";
  const currentStockStatus = searchParams.get("stockStatus") || "all";
  const currentSort = searchParams.get("sortBy") || "createdAt";
  const currentSortOrder = searchParams.get("sortOrder") || "desc";

  // Build combined sort string for select element
  const combinedSort =
    currentSort === "name"
      ? currentSortOrder === "desc"
        ? "name_desc"
        : "name_asc"
      : currentSortOrder === "asc"
      ? "createdAt_asc"
      : "createdAt_desc";

  const updateFilters = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === "" || value === "all") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });

    // Reset to page 1 whenever filters change (unless updating view)
    if (!("view" in updates)) {
      params.delete("page");
    }

    startTransition(() => {
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    });
  };

  const handleScroll = (direction: "left" | "right") => {
    if (scrollContainerRef.current) {
      const scrollAmount = direction === "left" ? -240 : 240;
      scrollContainerRef.current.scrollBy({
        left: scrollAmount,
        behavior: "smooth",
      });
    }
  };

  const hasActiveFilters =
    Boolean(currentSearch) ||
    Boolean(currentCategory) ||
    currentStatus !== "all" ||
    currentStockStatus !== "all" ||
    combinedSort !== "createdAt_desc";

  const clearAllFilters = () => {
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
      searchDebounceRef.current = null;
    }
    lastPushedSearchRef.current = "";
    setSearchValue("");

    const params = new URLSearchParams();
    if (currentView === "table") {
      params.set("view", "table");
    }
    startTransition(() => {
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    });
  };

  const handleSearchChange = (value: string) => {
    setSearchValue(value);
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
    }
    const trimmed = value.trim();
    searchDebounceRef.current = setTimeout(() => {
      lastPushedSearchRef.current = trimmed;
      updateFilters({ search: trimmed || null });
    }, 250);
  };

  const clearSearch = () => {
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
      searchDebounceRef.current = null;
    }
    lastPushedSearchRef.current = "";
    setSearchValue("");
    updateFilters({ search: null });
  };

  return (
    <div className="w-full min-w-0 bg-white rounded-2xl border border-[#EAE4DC] p-3 sm:p-4 shadow-2xs space-y-3">
      {/* Top Row: Search, Stock Status, Sort, View Toggle */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5 min-w-0">
        {/* Search Input */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#888] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search products by name, SKU, or barcode..."
            value={searchValue}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full pl-9 pr-8 py-2 text-xs bg-[#FAF8F5] border border-[#EAE4DC] rounded-xl text-[#202321] placeholder:text-[#999] focus:outline-none focus:ring-1 focus:ring-[#B38B45] focus:border-[#B38B45] transition-all"
          />
          {searchValue && (
            <button
              type="button"
              onClick={clearSearch}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-[#888] hover:text-[#202321] rounded"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filter Controls Row */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0">
          {/* Product Status Filter */}
          <div className="relative">
            <select
              value={currentStatus}
              onChange={(e) => updateFilters({ status: e.target.value })}
              className="text-xs font-medium bg-[#FAF8F5] border border-[#EAE4DC] rounded-xl py-2 px-3 pr-7 text-[#202321] hover:bg-[#F3EBD8]/40 focus:outline-none focus:ring-1 focus:ring-[#B38B45] cursor-pointer appearance-none transition-colors"
            >
              <option value="all">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="DRAFT">Draft</option>
              <option value="PENDING_APPROVAL">Pending Approval</option>
              <option value="INACTIVE">Inactive</option>
              <option value="ARCHIVED">Archived</option>
            </select>
            <SlidersHorizontal className="w-3 h-3 text-[#888] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Stock Status Filter */}
          <div className="relative">
            <select
              value={currentStockStatus}
              onChange={(e) => updateFilters({ stockStatus: e.target.value })}
              className="text-xs font-medium bg-[#FAF8F5] border border-[#EAE4DC] rounded-xl py-2 px-3 pr-7 text-[#202321] hover:bg-[#F3EBD8]/40 focus:outline-none focus:ring-1 focus:ring-[#B38B45] cursor-pointer appearance-none transition-colors"
            >
              <option value="all">All Stock Status</option>
              <option value="in_stock">In Stock (&gt;0)</option>
              <option value="low_stock">Low Stock (≤5)</option>
              <option value="out_of_stock">Out of Stock</option>
            </select>
            <SlidersHorizontal className="w-3 h-3 text-[#888] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Sort By Dropdown */}
          <select
            value={combinedSort}
            onChange={(e) => {
              const val = e.target.value;
              if (val === "name_asc") {
                updateFilters({ sortBy: "name", sortOrder: "asc" });
              } else if (val === "name_desc") {
                updateFilters({ sortBy: "name", sortOrder: "desc" });
              } else if (val === "createdAt_asc") {
                updateFilters({ sortBy: "createdAt", sortOrder: "asc" });
              } else {
                updateFilters({ sortBy: "createdAt", sortOrder: "desc" });
              }
            }}
            className="text-xs font-medium bg-[#FAF8F5] border border-[#EAE4DC] rounded-xl py-2 px-3 text-[#202321] hover:bg-[#F3EBD8]/40 focus:outline-none focus:ring-1 focus:ring-[#B38B45] cursor-pointer transition-colors"
          >
            <option value="createdAt_desc">Newest First</option>
            <option value="createdAt_asc">Oldest First</option>
            <option value="name_asc">Name: A to Z</option>
            <option value="name_desc">Name: Z to A</option>
          </select>

          {/* Grid / Table View Switcher */}
          <div className="flex items-center bg-[#FAF8F5] border border-[#EAE4DC] rounded-xl p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => updateFilters({ view: "grid" })}
              className={`p-1.5 rounded-lg text-xs font-medium transition-all ${
                currentView === "grid"
                  ? "bg-[#202321] text-white shadow-xs"
                  : "text-[#666] hover:text-[#202321] hover:bg-white"
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => updateFilters({ view: "table" })}
              className={`p-1.5 rounded-lg text-xs font-medium transition-all ${
                currentView === "table"
                  ? "bg-[#202321] text-white shadow-xs"
                  : "text-[#666] hover:text-[#202321] hover:bg-white"
              }`}
              title="Table View (Inventory List)"
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Reset Filters Button */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#B38B45] hover:text-[#8C6826] bg-[#FAF4E7] border border-[#EFE7D5] px-2.5 py-1.5 rounded-xl transition-colors shrink-0"
              title="Reset all filters"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Category Pills Row with Horizontal Scroll and Visible Controls */}
      <div className="relative w-full min-w-0 flex items-center pt-1 border-t border-[#EAE4DC]/60">
        {/* Left Scroll Control Button */}
        <button
          type="button"
          onClick={() => handleScroll("left")}
          className="shrink-0 p-1 mr-1 rounded-lg text-[#666] hover:text-[#202321] hover:bg-[#FAF4E7] border border-[#EAE4DC] bg-white transition-colors shadow-2xs z-10"
          title="Scroll categories left"
          aria-label="Scroll categories left"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        {/* Scrollable Container (Does NOT widen the page) */}
        <div
          ref={scrollContainerRef}
          className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto scrollbar-none py-1 scroll-smooth"
        >
          {/* All Categories Pill */}
          <button
            type="button"
            onClick={() => updateFilters({ categoryId: null })}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
              !currentCategory
                ? "bg-[#202321] text-white shadow-xs"
                : "bg-[#FAF8F5] text-[#555] hover:text-[#202321] hover:bg-[#F3EBD8]/60 border border-[#EAE4DC]"
            }`}
          >
            All Categories ({totalProductCount})
          </button>

          {/* Each Category */}
          {categories.map((cat) => {
            const count = cat._count?.products ?? 0;
            const isSelected = currentCategory === cat.id;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => updateFilters({ categoryId: cat.id })}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
                  isSelected
                    ? "bg-[#202321] text-white shadow-xs"
                    : "bg-[#FAF8F5] text-[#555] hover:text-[#202321] hover:bg-[#F3EBD8]/60 border border-[#EAE4DC]"
                }`}
              >
                {cat.name} ({count})
              </button>
            );
          })}
        </div>

        {/* Right Scroll Control Button */}
        <button
          type="button"
          onClick={() => handleScroll("right")}
          className="shrink-0 p-1 ml-1 rounded-lg text-[#666] hover:text-[#202321] hover:bg-[#FAF4E7] border border-[#EAE4DC] bg-white transition-colors shadow-2xs z-10"
          title="Scroll categories right"
          aria-label="Scroll categories right"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>

        {/* Manage Categories Modal Trigger */}
        <ManageCategoriesModal categories={categories} />
      </div>

      {isPending && (
        <div className="text-[11px] text-[#B38B45] font-medium animate-pulse pt-0.5">
          Updating catalog selection...
        </div>
      )}
    </div>
  );
}

