"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { ProductCard } from "./product-card";

interface ProductGridSectionProps {
  newArrivals: any[];
  bestSellers: any[];
}

export function ProductGridSection({
  newArrivals,
  bestSellers,
}: ProductGridSectionProps) {
  const [activeTab, setActiveTab] = useState<"new" | "popular">("new");

  const displayProducts = activeTab === "new" ? newArrivals : bestSellers;
  const viewAllLink = activeTab === "new" ? "/shop?sort=newest" : "/shop?sort=popular";

  if (!displayProducts || displayProducts.length === 0) return null;

  return (
    <section className="py-16 sm:py-20 bg-white border-b border-[#EAE4DC] text-[#202321]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header with Title and Tabs */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FAF8F4] border border-[#EAE4DC] shadow-2xs mb-3">
              <Sparkles className="w-3.5 h-3.5 text-[#B38B45]" />
              <span className="text-[11px] font-bold tracking-widest uppercase text-[#202321]">
                Atelier Catalog
              </span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal text-[#202321] tracking-tight">
              Curated for <span className="italic text-[#B38B45]">Delight</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 font-normal mt-1.5 max-w-xl">
              From developmental Montessori puzzles to hand-tied hair clips and waterproof jewellery.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start md:self-end">
            {/* Tabs */}
            <div className="inline-flex p-1 rounded-xl bg-[#FAF8F4] border border-[#EAE4DC] shadow-2xs">
              <button
                onClick={() => setActiveTab("new")}
                className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                  activeTab === "new"
                    ? "bg-[#202321] text-white shadow-xs"
                    : "text-slate-600 hover:text-[#202321]"
                }`}
              >
                New Arrivals
              </button>
              <button
                onClick={() => setActiveTab("popular")}
                className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                  activeTab === "popular"
                    ? "bg-[#202321] text-white shadow-xs"
                    : "text-slate-600 hover:text-[#202321]"
                }`}
              >
                Bestsellers
              </button>
            </div>

            {/* View All Link */}
            <Link
              href={viewAllLink}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FAF8F4] border border-[#EAE4DC] text-xs font-bold uppercase tracking-wider text-[#202321] hover:border-[#B38B45] hover:text-[#B38B45] transition-all shadow-2xs"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Responsive Grid: Desktop 4 cols, Tablet 3 cols, Mobile 2 cols */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {displayProducts.slice(0, 8).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        {/* Mobile View All Link */}
        <div className="mt-8 text-center sm:hidden">
          <Link
            href={viewAllLink}
            className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-[#FAF8F4] border border-[#EAE4DC] text-xs font-bold uppercase tracking-wider text-[#202321]"
          >
            <span>View All {activeTab === "new" ? "New Arrivals" : "Bestsellers"}</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#B38B45]" />
          </Link>
        </div>
      </div>
    </section>
  );
}
