"use client";

import { Star } from "lucide-react";

const STATS = [
  { value: "4.8", hasStar: true, label: "Average rating" },
  { value: "72K+", hasStar: false, label: "Toys delivered" },
  { value: "8.1K+", hasStar: false, label: "Happy families" },
  { value: "7+", hasStar: false, label: "Years serving parents" },
];

export function TrustStatsBar() {
  return (
    <section
      aria-label="Why parents trust Toyque"
      className="bg-[#1e2251] text-white py-8 sm:py-10 px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-[1320px] mx-auto">
        <p className="text-center text-xs font-extrabold uppercase tracking-[0.16em] text-[#ffc93c] mb-5 fk-font-heading">
          Why parents trust Toyque
        </p>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 text-center">
          {STATS.map((stat) => (
            <div key={stat.label} className="space-y-1">
              <div className="inline-flex items-center justify-center gap-1.5 text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white fk-font-heading">
                <span>{stat.value}</span>
                {stat.hasStar && (
                  <Star className="w-6 h-6 fill-[#ffc93c] text-[#ffc93c]" />
                )}
              </div>
              <p className="text-xs sm:text-sm text-white/80 font-medium">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
