"use client";

import Link from "next/link";

export function BrandStory() {
  return (
    <section
      id="about"
      className="py-14 sm:py-16 px-4 sm:px-6 lg:px-8 bg-[#edf3ff] border-t border-[#e2e5f0]"
    >
      <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left Image */}
        <div className="lg:col-span-6">
          <div className="relative aspect-[4/3] w-full rounded-[14px] overflow-hidden border border-[#e2e5f0] bg-white shadow-sm">
            <img
              src="/assets/gift-story.jpg"
              alt="Toyque curated wooden toys and gift unboxing"
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>
        </div>

        {/* Right Copy */}
        <div className="lg:col-span-6 space-y-5">
          <h2 className="text-[28px] sm:text-[34px] lg:text-[38px] font-extrabold text-[#1e2251] leading-[1.22] tracking-[-0.01em] fk-font-heading">
            Crafted for curious hands, trusted by parents
          </h2>

          <p className="text-sm sm:text-base text-[#4a4f78] leading-[1.8]">
            At Toyque, happiness lives in little everyday rituals &mdash; watching curious hands explore natural wooden puzzles, building imaginative worlds, and sharing screen-free playtime together. Every toy is hand-inspected for safety, rounded edges, and non-toxic finishes before it reaches your home.
          </p>

          <div className="pt-1">
            <Link
              href="/about"
              className="inline-block text-sm sm:text-base font-extrabold text-[#1e2251] underline decoration-[#ffc93c] decoration-[3px] underline-offset-4 hover:text-[#4a4f78] transition-colors fk-font-heading"
            >
              Read our story
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
