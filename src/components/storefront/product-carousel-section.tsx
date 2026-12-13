"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { ProductCard, ProductCardProps } from "./product-card";

interface ProductCarouselSectionProps {
  id?: string;
  title: string;
  subtitle: string;
  products: ProductCardProps["product"][];
  viewMoreHref: string;
  viewMoreLabel?: string;
}

export function ProductCarouselSection({
  id,
  title,
  subtitle,
  products,
  viewMoreHref,
  viewMoreLabel = "View more",
}: ProductCarouselSectionProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(1);

  if (products.length === 0) return null;

  const totalItems = products.length + 1;

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 0) {
      setActiveIndex(1);
      return;
    }
    const ratio = el.scrollLeft / maxScroll;
    setActiveIndex(Math.min(totalItems, Math.max(1, Math.round(ratio * (totalItems - 1)) + 1)));
  };

  const scrollByAmount = (dir: number) => {
    scrollRef.current?.scrollBy({ left: dir * 320, behavior: "smooth" });
  };

  return (
    <section id={id} className="py-12 sm:py-14 px-4 sm:px-6 lg:px-8 bg-white">
      <div className="max-w-[1320px] mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <h2 className="text-[28px] sm:text-[36px] lg:text-[40px] font-extrabold text-[#1e2251] leading-[1.24] tracking-[-0.01em] fk-font-heading">
            {title}
          </h2>
          <p className="text-sm sm:text-base text-[#4a4f78] mt-2">{subtitle}</p>
        </div>

        <div className="relative">
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="flex gap-4 sm:gap-5 overflow-x-auto fk-no-scrollbar scroll-smooth pb-2 snap-x snap-mandatory"
          >
            {products.map((product) => (
              <div
                key={product.id}
                className="shrink-0 w-[230px] sm:w-[260px] lg:w-[280px] snap-start"
              >
                <ProductCard product={product} />
              </div>
            ))}

            {/* "There's plenty more / View more" end card */}
            <Link
              href={viewMoreHref}
              className="shrink-0 w-[230px] sm:w-[260px] lg:w-[280px] rounded-[14px] border border-[#e2e5f0] bg-[#edf3ff] hover:bg-[#e1ebff] p-6 flex flex-col items-center justify-center text-center gap-3 transition-colors snap-start min-h-[300px]"
            >
              <span className="text-lg font-extrabold text-[#1e2251] fk-font-heading">
                There&apos;s plenty more
              </span>
              <span className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#ffc93c] text-[#1e2251] text-xs font-extrabold shadow-xs">
                <span>{viewMoreLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          </div>

          <button
            type="button"
            onClick={() => scrollByAmount(-1)}
            aria-label="Scroll left"
            className="hidden md:flex absolute -left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white border border-[#e2e5f0] text-[#1e2251] shadow-md items-center justify-center hover:bg-[#ffc93c] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount(1)}
            aria-label="Scroll right"
            className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white border border-[#e2e5f0] text-[#1e2251] shadow-md items-center justify-center hover:bg-[#ffc93c] transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Progress Indicator */}
        <div className="mt-5 flex items-center justify-center gap-3">
          <div className="w-40 h-1 bg-[#e2e5f0] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#1e2251] rounded-full transition-all duration-300"
              style={{ width: `${(activeIndex / totalItems) * 100}%` }}
            />
          </div>
          <span className="text-xs font-bold text-[#4a4f78]">
            {activeIndex} of {totalItems}
          </span>
        </div>
      </div>
    </section>
  );
}
