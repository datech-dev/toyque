"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Sparkles, ShieldCheck, Truck, Heart } from "lucide-react";

interface HeroSlide {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  image: string;
  href: string;
  cta: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: "curated",
    tag: "The Toyque Edit",
    title: "Hair Accessories & Keepsakes",
    subtitle: "Snag-free satin bows, floral claw clips & plush treasures",
    image: "/assets/hero-flatlay.jpg",
    href: "/shop?category=hair-accessories",
    cta: "Shop Hair Edit",
  },
  {
    id: "jewellery",
    tag: "Waterproof & Skin-Safe",
    title: "18K Anti-Tarnish Jewellery",
    subtitle: "Earrings, dainty pendants & charm bracelets made for daily glow",
    image: "/products/catalog/RA-BR-01-cover.webp",
    href: "/shop?category=jewellery",
    cta: "Shop Jewellery",
  },
  {
    id: "toys",
    tag: "Montessori Inspired",
    title: "Wooden Toys for Little Hands",
    subtitle: "Natural beech wood games & non-toxic sensory puzzles",
    image: "/products/catalog/RA-TY-01-cover.webp",
    href: "/shop?category=kids-toys",
    cta: "Shop Kids' Toys",
  },
];

const MARQUEE_ITEMS = [
  "Hand-Finished Hair Accessories",
  "18K Anti-Tarnish Jewellery",
  "Child-Safe Wooden Toys",
  "Free Shipping Over ₹499",
  "Pan-India Tracked Delivery",
  "Gift-Ready Packaging",
];

interface HeroBannerProps {
  ctaText?: string;
  ctaLink?: string;
}

export function HeroBanner({
  ctaText = "Discover the collection",
  ctaLink = "/shop",
}: HeroBannerProps) {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const current = HERO_SLIDES[activeSlide];

  return (
    <div id="home">
      <section className="relative overflow-hidden bg-gradient-to-br from-[#FFF0F6] via-[#FFF9DB] to-[#E6FCF5] border-b border-[#E9D8FD]">
        {/* Playful colourful ambient radial accents */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#FF8FAB]/45 blur-3xl opacity-80"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/3 left-1/2 w-80 h-80 rounded-full bg-[#FFD166]/45 blur-3xl opacity-75"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-0 w-96 h-96 rounded-full bg-[#72EFDD]/45 blur-3xl opacity-80"
        />

        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-10 md:py-14 lg:py-16 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* LEFT: Animated Editorial Copy */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col items-start text-left"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.08, duration: 0.4 }}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-[#ebdcd0] shadow-2xs mb-5"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#B38B45]" />
                <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#460329]">
                  Hair Accessories &middot; Jewellery &middot; Kids&apos; Toys
                </span>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.14, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                className="text-4xl sm:text-5xl lg:text-[62px] leading-[1.06] text-[#2c1620] font-medium tracking-tight mb-5"
                style={{ fontFamily: "var(--serif)" }}
              >
                Small treasures.
                <br />
                <em className="italic font-semibold text-transparent bg-clip-text bg-gradient-to-r from-[#FF4D8D] via-[#7C3AED] to-[#00B4D8]">
                  Playful everyday joy.
                </em>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.22, duration: 0.5 }}
                className="text-sm sm:text-base text-[#6e5760] leading-relaxed max-w-lg mb-7"
              >
                Thoughtfully curated floral hair clips, waterproof 18K anti-tarnish jewellery, and natural wooden kids&apos; toys designed to elevate your style and brighten their play.
              </motion.p>

              {/* Animated CTA Buttons */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.5 }}
                className="flex flex-wrap items-center gap-3.5 mb-8"
              >
                <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
                  <Link
                    href={ctaLink}
                    className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-gradient-to-r from-[#FF4D8D] to-[#7C3AED] hover:from-[#FF2E79] hover:to-[#6D28D9] text-white text-sm font-semibold shadow-lg shadow-[#7C3AED]/25 transition-all"
                  >
                    <span>{ctaText}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </motion.div>

                <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
                  <Link
                    href="/shop?category=kids-toys"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#FFF3B0] hover:bg-[#FFE066] text-[#231942] border border-[#FFD166] text-sm font-semibold transition-colors shadow-2xs"
                  >
                    <span>Shop Kids&apos; Toys</span>
                  </Link>
                </motion.div>
              </motion.div>

              {/* Subtle Micro-Trust Badges */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.38, duration: 0.5 }}
                className="grid grid-cols-3 gap-3 sm:gap-5 pt-5 border-t border-[#e5d5ca] w-full max-w-lg"
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#8b3e55] shrink-0" />
                  <span className="text-[11px] font-medium text-[#5c3f47] leading-tight">
                    Anti-Tarnish &amp; Kid-Safe
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#8b3e55] shrink-0" />
                  <span className="text-[11px] font-medium text-[#5c3f47] leading-tight">
                    Free Ship ₹499+
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Heart className="w-4 h-4 text-[#8b3e55] shrink-0" />
                  <span className="text-[11px] font-medium text-[#5c3f47] leading-tight">
                    Hand-Inspected
                  </span>
                </div>
              </motion.div>
            </motion.div>

            {/* RIGHT: Smooth Auto-Cycling Animated Showcase Stage */}
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <div className="relative rounded-3xl overflow-hidden bg-[#f7efe7] border border-[#e8d9ce] shadow-xl shadow-[#460329]/8 aspect-[4/3] sm:aspect-[16/12]">
                {/* Keep all slides mounted so images preload cleanly and crossfade without a blank flash */}
                {HERO_SLIDES.map((slide, idx) => {
                  const isSlideActive = idx === activeSlide;
                  return (
                    <motion.div
                      key={slide.id}
                      initial={false}
                      animate={{
                        opacity: isSlideActive ? 1 : 0,
                        scale: isSlideActive ? 1 : 1.03,
                      }}
                      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                      aria-hidden={!isSlideActive}
                      className={`absolute inset-0 ${isSlideActive ? "z-10" : "z-0 pointer-events-none"}`}
                    >
                      <img
                        src={slide.image}
                        alt={slide.title}
                        loading="eager"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#200615]/70 via-[#200615]/10 to-transparent" />
                    </motion.div>
                  );
                })}

                {/* Active Collection Caption Card at Bottom */}
                <div className="absolute inset-x-4 bottom-4 sm:inset-x-6 sm:bottom-6 z-20 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={current.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.35 }}
                      className="bg-white/95 backdrop-blur-md rounded-2xl px-4 py-3 sm:px-5 sm:py-3.5 border border-[#ebdcd0] shadow-lg max-w-sm"
                    >
                      <span className="block text-[10px] font-bold tracking-[0.16em] uppercase text-[#8b3e55] mb-0.5">
                        {current.tag}
                      </span>
                      <p
                        className="text-lg sm:text-xl font-medium text-[#2c1620] leading-tight"
                        style={{ fontFamily: "var(--serif)" }}
                      >
                        {current.title}
                      </p>
                      <p className="text-[11px] text-[#6b635b] mt-0.5 line-clamp-1">
                        {current.subtitle}
                      </p>
                    </motion.div>
                  </AnimatePresence>

                  <Link
                    href={current.href}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white hover:bg-[#460329] text-[#460329] hover:text-white text-xs font-semibold shadow-md transition-colors self-start sm:self-end shrink-0"
                  >
                    <span>{current.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {/* Interactive Slide Switcher Pills */}
              <div className="flex items-center justify-center gap-2 mt-4">
                {HERO_SLIDES.map((slide, idx) => {
                  const isActive = idx === activeSlide;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
                      aria-label={`Show ${slide.title}`}
                      className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                        isActive
                          ? "w-8 bg-[#460329]"
                          : "w-2.5 bg-[#d6c3b8] hover:bg-[#8b3e55]"
                      }`}
                    />
                  );
                })}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

              {/* Smooth Infinite Animated Brand Marquee */}
      <div className="bg-gradient-to-r from-[#6C2BD9] via-[#FF4D8D] to-[#FF8A00] text-white py-2.5 overflow-hidden">
        <div className="flex w-max animate-[marquee_28s_linear_infinite] hover:[animation-play-state:paused]">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <div key={idx} className="flex items-center gap-6 px-6 whitespace-nowrap">
              <span className="text-[11px] font-semibold tracking-[0.14em] uppercase">
                {item}
              </span>
              <span className="text-[#FFE066] text-xs" aria-hidden="true">
                ✦
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
