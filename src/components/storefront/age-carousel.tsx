"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

const AGE_CARDS = [
  {
    label: "0–2 Years",
    subtitle: "Infants & Toddlers",
    href: "/shop?age=0-2+Years",
    bg: "bg-[#FFF3C4]",
    badge: "bg-[#ffc93c] text-[#1e2251]",
    image: "/assets/toys/cat-puzzle.png",
  },
  {
    label: "3–5 Years",
    subtitle: "Preschoolers",
    href: "/shop?age=3-5+Years",
    bg: "bg-[#D8F3DC]",
    badge: "bg-[#1fa86a] text-white",
    image: "/assets/toys/hammer.png",
  },
  {
    label: "6–8 Years",
    subtitle: "Early Learners",
    href: "/shop?age=6-8+Years",
    bg: "bg-[#E0F2FE]",
    badge: "bg-[#1e2251] text-white",
    image: "/assets/toys/maze.png",
  },
  {
    label: "9+ Years",
    subtitle: "Big Kids",
    href: "/shop?age=9%2B+Years",
    bg: "bg-[#FFE5D9]",
    badge: "bg-[#e8473d] text-white",
    image: "/assets/toys/chess.png",
  },
  {
    label: "All Ages",
    subtitle: "Family Favourites",
    href: "/shop",
    bg: "bg-[#EDE9FE]",
    badge: "bg-[#1e2251] text-white",
    image: "/assets/toys/xo.png",
  },
];

export function AgeCarousel() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(1);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 0) {
      setActiveIndex(1);
      return;
    }
    const ratio = el.scrollLeft / maxScroll;
    const idx = Math.min(AGE_CARDS.length, Math.max(1, Math.round(ratio * (AGE_CARDS.length - 1)) + 1));
    setActiveIndex(idx);
  };

  const scrollByAmount = (dir: number) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 320, behavior: "smooth" });
  };

  return (
    <section className="py-12 sm:py-14 px-4 sm:px-6 lg:px-8 bg-white">
      <div className="max-w-[1320px] mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <h2 className="text-[28px] sm:text-[36px] lg:text-[40px] font-extrabold text-[#1e2251] leading-[1.24] tracking-[-0.01em] fk-font-heading">
            Shop by Age
          </h2>
          <p className="text-sm sm:text-base text-[#4a4f78] mt-2">
            Pick your child&apos;s age to see toys that suit them now.
          </p>
        </div>

        <div className="relative">
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="flex gap-4 sm:gap-5 overflow-x-auto fk-no-scrollbar scroll-smooth pb-2 snap-x snap-mandatory"
          >
            {AGE_CARDS.map((card) => (
              <Link
                key={card.label}
                href={card.href}
                className={`group shrink-0 w-[210px] sm:w-[240px] lg:w-[calc(20%-16px)] min-w-[205px] rounded-[14px] ${card.bg} border border-[#e2e5f0] p-4 flex flex-col items-center text-center transition-transform duration-200 hover:-translate-y-1 snap-start`}
              >
                <div className="w-full aspect-square rounded-[10px] bg-white/80 overflow-hidden mb-3.5 p-3 flex items-center justify-center">
                  <img
                    src={card.image}
                    alt={card.label}
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                </div>
                <span
                  className={`inline-block px-3 py-1 rounded-full text-xs font-extrabold mb-1 fk-font-heading ${card.badge}`}
                >
                  {card.label}
                </span>
                <span className="text-xs font-semibold text-[#4a4f78]">
                  {card.subtitle}
                </span>
              </Link>
            ))}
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
              style={{ width: `${(activeIndex / AGE_CARDS.length) * 100}%` }}
            />
          </div>
          <span className="text-xs font-bold text-[#4a4f78]">
            {activeIndex} of {AGE_CARDS.length}
          </span>
        </div>
      </div>
    </section>
  );
}
