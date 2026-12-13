"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface HeroSlide {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  image: string;
  href: string;
  cta: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: "adventures",
    eyebrow: "CURATED FOR CURIOUS MINDS",
    title: "Little Smiles, Big Adventures!",
    subtitle:
      "Safe, non-toxic wooden toys, sensory puzzles, and joyful playroom favourites crafted for every age.",
    image: "/assets/kids-play-nursery.jpg",
    href: "/shop",
    cta: "SHOP NOW",
  },
  {
    id: "wooden",
    eyebrow: "MONTESSORI INSPIRED",
    title: "Timeless Wooden Play",
    subtitle:
      "Natural beech wood games and developmental puzzles finished with baby-safe water colours.",
    image: "/products/catalog/RA-TY-01-cover.webp",
    href: "/shop?category=kids-toys",
    cta: "SHOP WOODEN TOYS",
  },
  {
    id: "gifting",
    eyebrow: "BIRTHDAY & RETURN GIFTS",
    title: "Thoughtful Gifts Under ₹999",
    subtitle:
      "Hand-inspected keepsake toys wrapped ready for birthdays, milestones, and everyday celebrations.",
    image: "/assets/gift-story.jpg",
    href: "/shop?maxPrice=999",
    cta: "EXPLORE GIFTS",
  },
];

export function HeroBanner() {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => clearInterval(timer);
  }, []);

  const current = HERO_SLIDES[activeSlide];

  const prevSlide = () => {
    setActiveSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const nextSlide = () => {
    setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  return (
    <section id="home" className="bg-white py-4 sm:py-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1320px] mx-auto relative rounded-[14px] overflow-hidden border border-[#e2e5f0] bg-[#edf3ff]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center min-h-[380px] sm:min-h-[440px]">
          {/* Left Copy */}
          <div className="lg:col-span-6 p-7 sm:p-10 lg:p-14 space-y-5 z-10">
            <span className="inline-block px-3.5 py-1 rounded-full bg-white text-[#1e2251] text-xs font-extrabold uppercase tracking-wider border border-[#e2e5f0]">
              {current.eyebrow}
            </span>

            <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-extrabold text-[#1e2251] leading-[1.16] tracking-[-0.01em] fk-font-heading">
              {current.title}
            </h1>

            <p className="text-sm sm:text-base text-[#4a4f78] leading-relaxed max-w-lg">
              {current.subtitle}
            </p>

            <div className="pt-1 flex items-center gap-4">
              <Link
                href={current.href}
                className="inline-flex items-center justify-center rounded-full bg-[#ffc93c] hover:bg-[#f5b400] text-[#1e2251] font-extrabold text-sm px-8 py-3.5 shadow-sm transition-all hover:-translate-y-0.5 fk-font-heading"
              >
                {current.cta}
              </Link>
              <Link
                href="/shop?sort=popular"
                className="text-sm font-bold text-[#1e2251] underline decoration-[#ffc93c] decoration-2 underline-offset-4 hover:text-[#4a4f78] transition-colors"
              >
                View Bestsellers
              </Link>
            </div>
          </div>

          {/* Right Visual */}
          <div className="lg:col-span-6 relative h-64 sm:h-80 lg:h-[440px] w-full overflow-hidden">
            <img
              src={current.image}
              alt={current.title}
              className="w-full h-full object-cover transition-transform duration-700"
            />
            <div className="hidden lg:block absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#edf3ff] to-transparent" />
          </div>
        </div>

        {/* Slide Controls */}
        <button
          type="button"
          onClick={prevSlide}
          aria-label="Previous slide"
          className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-[#1e2251] shadow-md items-center justify-center transition-colors cursor-pointer z-20"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={nextSlide}
          aria-label="Next slide"
          className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-[#1e2251] shadow-md items-center justify-center transition-colors cursor-pointer z-20"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Dots */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 z-20 bg-white/85 backdrop-blur-xs px-3 py-1.5 rounded-full">
          {HERO_SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveSlide(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                idx === activeSlide ? "w-6 bg-[#1e2251]" : "w-2 bg-[#1e2251]/30"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
