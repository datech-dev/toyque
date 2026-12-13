"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";

const CATEGORY_CARDS = [
  {
    label: "Wooden Toys",
    href: "/shop?category=kids-toys",
    image: "/assets/toys/hammer.png",
  },
  {
    label: "Sensory Puzzles",
    href: "/shop?search=puzzle",
    image: "/assets/toys/cat-puzzle.png",
  },
  {
    label: "Playroom Classics",
    href: "/shop",
    image: "/assets/kids-play-nursery.jpg",
  },
  {
    label: "Below ₹999",
    href: "/shop?maxPrice=999",
    image: "/assets/toys/xo.png",
  },
  {
    label: "Brain Games",
    href: "/shop?search=maze",
    image: "/assets/toys/maze.png",
  },
  {
    label: "Gift Hampers",
    href: "/shop?sort=newest",
    image: "/assets/gift-story.jpg",
  },
];

export function CategoryCarousel() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(1);

  const totalItems = CATEGORY_CARDS.length + 1;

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
    <section className="py-12 sm:py-14 px-4 sm:px-6 lg:px-8 bg-[#f8f9fc] border-y border-[#e2e5f0]">
      <div className="max-w-[1320px] mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <h2 className="text-[28px] sm:text-[36px] lg:text-[40px] font-extrabold text-[#1e2251] leading-[1.24] tracking-[-0.01em] fk-font-heading">
            Shop by Category
          </h2>
          <p className="text-sm sm:text-base text-[#4a4f78] mt-2">
            Explore our thoughtfully curated collections for every kind of play.
          </p>
        </div>

        <div className="relative">
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="flex gap-4 sm:gap-5 overflow-x-auto fk-no-scrollbar scroll-smooth pb-2 snap-x snap-mandatory"
          >
            {CATEGORY_CARDS.map((cat) => (
              <Link
                key={cat.label}
                href={cat.href}
                className="group shrink-0 w-[220px] sm:w-[250px] rounded-[14px] bg-white border border-[#e2e5f0] overflow-hidden hover:shadow-md transition-all duration-200 hover:-translate-y-1 snap-start"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#edf3ff]">
                  <img
                    src={cat.image}
                    alt={cat.label}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                </div>
                <div className="p-4 text-center">
                  <span className="text-base font-extrabold text-[#1e2251] fk-font-heading">
                    {cat.label}
                  </span>
                </div>
              </Link>
            ))}

            {/* View all end card */}
            <Link
              href="/shop"
              className="shrink-0 w-[220px] sm:w-[250px] rounded-[14px] bg-[#1e2251] text-white p-6 flex flex-col items-center justify-center text-center gap-3 hover:bg-[#2a306e] transition-colors snap-start"
            >
              <span className="text-lg font-extrabold fk-font-heading">View all</span>
              <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#ffc93c] text-[#1e2251] text-xs font-extrabold">
                <span>Browse Catalog</span>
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
