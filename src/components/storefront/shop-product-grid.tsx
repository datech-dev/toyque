"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { ProductCard, ProductCardProps } from "./product-card";

interface ShopProductGridProps {
  initialProducts: ProductCardProps["product"][];
  initialPage: number;
  totalPages: number;
  totalCount: number;
  filterQuery: {
    category?: string;
    age?: string;
    search?: string;
    sort?: string;
    inStock?: string;
    minPrice?: string;
    maxPrice?: string;
  };
}

export function ShopProductGrid({
  initialProducts,
  initialPage,
  totalPages,
  totalCount,
  filterQuery,
}: ShopProductGridProps) {
  const [products, setProducts] = useState(initialProducts);
  const [page, setPage] = useState(initialPage);
  const [isLoading, setIsLoading] = useState(false);

  const hasMore = page < totalPages && products.length < totalCount;

  const handleShowMore = async () => {
    if (isLoading || !hasMore) return;
    setIsLoading(true);
    const nextPage = page + 1;

    try {
      const params = new URLSearchParams();
      if (filterQuery.category) params.set("category", filterQuery.category);
      if (filterQuery.age) params.set("age", filterQuery.age);
      if (filterQuery.search) params.set("search", filterQuery.search);
      if (filterQuery.sort) params.set("sort", filterQuery.sort);
      if (filterQuery.inStock) params.set("inStock", filterQuery.inStock);
      if (filterQuery.minPrice) params.set("minPrice", filterQuery.minPrice);
      if (filterQuery.maxPrice) params.set("maxPrice", filterQuery.maxPrice);
      params.set("page", String(nextPage));
      params.set("pageSize", "24");

      const res = await fetch(`/api/storefront/products?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        const incoming: ProductCardProps["product"][] = data.products || [];
        setProducts((prev) => {
          const existingIds = new Set(prev.map((p) => p.id));
          const uniqueIncoming = incoming.filter((p) => !existingIds.has(p.id));
          return [...prev, ...uniqueIncoming];
        });
        setPage(nextPage);
      }
    } catch (err) {
      console.error("Failed to load more products:", err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      {hasMore && (
        <div className="mt-10 flex flex-col items-center gap-3">
          <p className="text-xs font-bold text-[#4a4f78]">
            Showing {products.length} of {totalCount} products
          </p>
          <button
            type="button"
            onClick={handleShowMore}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#ffc93c] hover:bg-[#f5b400] text-[#1e2251] font-extrabold text-sm px-8 py-3 shadow-xs transition-all hover:-translate-y-0.5 disabled:opacity-60 cursor-pointer fk-font-heading"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Loading...</span>
              </>
            ) : (
              <span>Show more</span>
            )}
          </button>
        </div>
      )}
    </>
  );
}
