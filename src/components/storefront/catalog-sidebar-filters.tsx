"use client";

import { useState, useTransition } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X, RotateCcw } from "lucide-react";

interface CategoryOption {
  id: string;
  name: string;
  slug: string;
  productCount: number;
}

interface CatalogSidebarFiltersProps {
  categories: CategoryOption[];
}

const AGE_GROUPS = ["0-2 Years", "3-5 Years", "6-8 Years", "9+ Years"];

export function CatalogSidebarFilters({ categories }: CatalogSidebarFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const activeCategory = searchParams.get("category") || "";
  const activeAge = searchParams.get("age") || "";
  const activeInStock = searchParams.get("inStock") === "true";
  const activeMinPrice = searchParams.get("minPrice") || "";
  const activeMaxPrice = searchParams.get("maxPrice") || "";

  const [minInput, setMinInput] = useState(activeMinPrice);
  const [maxInput, setMaxInput] = useState(activeMaxPrice);

  const updateParams = (updates: Record<string, string | undefined | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");
    Object.entries(updates).forEach(([k, v]) => {
      if (!v) params.delete(k);
      else params.set(k, v);
    });
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    });
  };

  const applyPrice = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams({
      minPrice: minInput.trim() || undefined,
      maxPrice: maxInput.trim() || undefined,
    });
  };

  const resetAll = () => {
    setMinInput("");
    setMaxInput("");
    startTransition(() => {
      router.push(pathname, { scroll: false });
    });
  };

  const hasActiveFilters = Boolean(
    activeCategory || activeAge || activeInStock || activeMinPrice || activeMaxPrice
  );

  const filterBody = (
    <div className="space-y-6 text-sm text-[#1e2251]">
      {hasActiveFilters && (
        <button
          type="button"
          onClick={resetAll}
          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#e8473d] hover:underline cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset all filters</span>
        </button>
      )}

      {/* Availability */}
      <div className="space-y-2.5 pb-5 border-b border-[#e2e5f0]">
        <h3 className="text-sm font-extrabold text-[#1e2251] fk-font-heading">
          Availability
        </h3>
        <label className="flex items-center gap-2.5 cursor-pointer select-none text-[#4a4f78] hover:text-[#1e2251]">
          <input
            type="checkbox"
            checked={activeInStock}
            onChange={(e) =>
              updateParams({ inStock: e.target.checked ? "true" : undefined })
            }
            className="w-4 h-4 rounded border-[#e2e5f0] accent-[#1e2251] cursor-pointer"
          />
          <span className="font-semibold text-xs sm:text-sm">In stock only</span>
        </label>
      </div>

      {/* Price */}
      <div className="space-y-3 pb-5 border-b border-[#e2e5f0]">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[#1e2251] fk-font-heading">
            Price (₹)
          </h3>
          {(activeMinPrice || activeMaxPrice) && (
            <button
              type="button"
              onClick={() => {
                setMinInput("");
                setMaxInput("");
                updateParams({ minPrice: undefined, maxPrice: undefined });
              }}
              className="text-xs font-bold text-[#4a4f78] underline cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>

        <form onSubmit={applyPrice} className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-[#4a4f78] mb-1">
                From
              </label>
              <input
                type="number"
                min={0}
                placeholder="0"
                value={minInput}
                onChange={(e) => setMinInput(e.target.value)}
                className="w-full px-2.5 py-2 rounded-[10px] border border-[#e2e5f0] text-xs font-semibold text-[#1e2251] focus:outline-none focus:border-[#1e2251]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#4a4f78] mb-1">
                To
              </label>
              <input
                type="number"
                min={0}
                placeholder="2999"
                value={maxInput}
                onChange={(e) => setMaxInput(e.target.value)}
                className="w-full px-2.5 py-2 rounded-[10px] border border-[#e2e5f0] text-xs font-semibold text-[#1e2251] focus:outline-none focus:border-[#1e2251]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2 rounded-[10px] bg-[#edf3ff] hover:bg-[#ffc93c] text-[#1e2251] text-xs font-extrabold transition-colors cursor-pointer"
          >
            Apply Price
          </button>
        </form>

        <div className="flex flex-wrap gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => {
              setMinInput("");
              setMaxInput("999");
              updateParams({ minPrice: undefined, maxPrice: "999" });
            }}
            className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
              activeMaxPrice === "999" && !activeMinPrice
                ? "bg-[#1e2251] text-white border-[#1e2251]"
                : "bg-white text-[#4a4f78] border-[#e2e5f0] hover:border-[#1e2251]"
            }`}
          >
            Under ₹999
          </button>
          <button
            type="button"
            onClick={() => {
              setMinInput("1000");
              setMaxInput("");
              updateParams({ minPrice: "1000", maxPrice: undefined });
            }}
            className={`px-2.5 py-1 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
              activeMinPrice === "1000" && !activeMaxPrice
                ? "bg-[#1e2251] text-white border-[#1e2251]"
                : "bg-white text-[#4a4f78] border-[#e2e5f0] hover:border-[#1e2251]"
            }`}
          >
            Above ₹999
          </button>
        </div>
      </div>

      {/* Age Group */}
      <div className="space-y-2.5 pb-5 border-b border-[#e2e5f0]">
        <h3 className="text-sm font-extrabold text-[#1e2251] fk-font-heading">
          Shop by Age
        </h3>
        <div className="space-y-1.5">
          {AGE_GROUPS.map((age) => {
            const isSelected = activeAge === age;
            return (
              <button
                key={age}
                type="button"
                onClick={() => updateParams({ age: isSelected ? undefined : age })}
                className={`w-full text-left px-3 py-1.5 rounded-[10px] text-xs font-bold transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-[#1e2251] text-white"
                    : "text-[#4a4f78] hover:bg-[#edf3ff] hover:text-[#1e2251]"
                }`}
              >
                {age}
              </button>
            );
          })}
        </div>
      </div>

      {/* Categories */}
      {categories.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="text-sm font-extrabold text-[#1e2251] fk-font-heading">
            Category
          </h3>
          <div className="space-y-1">
            {categories.map((cat) => {
              const isSelected = activeCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() =>
                    updateParams({ category: isSelected ? undefined : cat.slug })
                  }
                  className={`w-full flex items-center justify-between px-3 py-1.5 rounded-[10px] text-xs font-bold transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-[#1e2251] text-white"
                      : "text-[#4a4f78] hover:bg-[#edf3ff] hover:text-[#1e2251]"
                  }`}
                >
                  <span className="truncate">{cat.name}</span>
                  <span className="text-[11px] opacity-75">({cat.productCount})</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Mobile Filter Trigger */}
      <div className="lg:hidden mb-4">
        <button
          type="button"
          onClick={() => setIsMobileOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[12px] border border-[#e2e5f0] bg-white text-xs font-extrabold text-[#1e2251] shadow-2xs cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>Filter</span>
        </button>
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0">
        <div className="bg-white rounded-[14px] border border-[#e2e5f0] p-5 sticky top-36">
          {filterBody}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1e2251]/45 backdrop-blur-xs"
            onClick={() => setIsMobileOpen(false)}
          />
          <div className="relative w-80 max-w-[85vw] bg-white h-full shadow-2xl p-5 overflow-y-auto z-10">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#e2e5f0]">
              <span className="text-base font-extrabold text-[#1e2251] fk-font-heading">
                Filters
              </span>
              <button
                type="button"
                onClick={() => setIsMobileOpen(false)}
                aria-label="Close filters"
                className="p-1.5 rounded-full hover:bg-[#edf3ff] text-[#1e2251] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterBody}
          </div>
        </div>
      )}
    </>
  );
}
