"use client";

import { useTransition } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";

export function ShopSortSelect({ currentSort }: { currentSort: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const handleChange = (val: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");
    if (val) params.set("sort", val);
    else params.delete("sort");
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    });
  };

  return (
    <div className="flex items-center gap-2">
      <label htmlFor="shop-sort" className="text-xs font-bold text-[#4a4f78]">
        Sort by:
      </label>
      <select
        id="shop-sort"
        value={currentSort}
        onChange={(e) => handleChange(e.target.value)}
        className="px-3 py-2 rounded-[10px] border border-[#e2e5f0] bg-white text-xs sm:text-sm font-bold text-[#1e2251] focus:outline-none focus:border-[#1e2251] cursor-pointer"
      >
        <option value="popular">Best selling</option>
        <option value="newest">Date, new to old</option>
        <option value="price_asc">Price, low to high</option>
        <option value="price_desc">Price, high to low</option>
      </select>
    </div>
  );
}
