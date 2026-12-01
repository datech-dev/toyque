import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Sparkles, CheckCircle2 } from "lucide-react";
import { ProductCard } from "./product-card";

interface ToysSectionProps {
  products: any[];
}

export function ToysSection({ products }: ToysSectionProps) {
  return (
    <section className="py-16 sm:py-20 bg-[#EDF3E8] border-b border-[#D5E2CD] text-[#202321] overflow-hidden relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/90 border border-emerald-800/20 shadow-2xs mb-3">
              <Sparkles className="w-3.5 h-3.5 text-emerald-800" />
              <span className="text-[11px] font-bold tracking-widest uppercase text-emerald-900">
                Children&apos;s Toys Atelier
              </span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal tracking-tight text-[#202321]">
              Heirloom Play for <span className="italic text-emerald-800">Curious Minds</span>
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-slate-700 font-normal max-w-xl leading-relaxed">
              Natural European solid beechwood, child-safe water-based paints, and tactile developmental puzzles designed for growing hands.
            </p>
          </div>

          <Link
            href="/shop?category=kids-toys"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#202321] text-white text-xs font-bold uppercase tracking-wider hover:bg-black transition-all shadow-xs self-start md:self-end"
          >
            <span>Explore Toys (9)</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#C6A66B]" />
          </Link>
        </div>

        {/* Split Editorial Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center mb-12">
          {/* Left Editorial Visual (5 Cols) */}
          <div className="lg:col-span-5 relative">
            <div className="relative aspect-[4/5] rounded-3xl overflow-hidden bg-white border border-[#D5E2CD] shadow-md">
              <Image
                src="/assets/kids-play-nursery.jpg"
                alt="Ruha Aura Wooden Play Room"
                fill
                className="object-cover object-center"
                sizes="(max-width: 1024px) 100vw, 40vw"
              />
            </div>

            {/* Overlapping Floating Frosted Badge */}
            <div className="absolute -bottom-4 right-4 sm:right-6 bg-white/95 backdrop-blur-md rounded-2xl border border-[#D5E2CD] p-3.5 shadow-lg max-w-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block">
                European Beech Wood
              </span>
              <p className="text-xs font-bold text-[#202321] mt-0.5">
                Smooth Hand-Sanded Edges
              </p>
            </div>
          </div>

          {/* Right Narrative & Verified Standards (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-4">
              <h3 className="font-serif text-2xl sm:text-3xl font-normal text-[#202321]">
                Pure natural wood crafted without synthetic plastics.
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed font-normal">
                Modern toy bins overflow with cheap molded plastics and flashing batteries. We design timeless tactile wooden toys that foster motor dexterity, patience, and imagination across childhood years.
              </p>
            </div>

            {/* 3 Verified Quality Highlights */}
            <div className="space-y-3.5 pt-2">
              <div className="flex items-start gap-3 bg-white/70 p-3.5 rounded-2xl border border-[#D5E2CD]">
                <CheckCircle2 className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs sm:text-sm font-bold text-[#202321] block">
                    100% Solid European Beech Wood
                  </span>
                  <p className="text-xs text-slate-600 font-normal">
                    Heavyweight grain with bevelled radius corners; durable enough to pass down to younger siblings.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-white/70 p-3.5 rounded-2xl border border-[#D5E2CD]">
                <CheckCircle2 className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs sm:text-sm font-bold text-[#202321] block">
                    Certified Food-Safe Water Paints
                  </span>
                  <p className="text-xs text-slate-600 font-normal">
                    Coloured strictly with non-toxic, salivary-resistant organic water stains meeting EN71 safety standards.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-white/70 p-3.5 rounded-2xl border border-[#D5E2CD]">
                <CheckCircle2 className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs sm:text-sm font-bold text-[#202321] block">
                    Montessori Open-Ended Play
                  </span>
                  <p className="text-xs text-slate-600 font-normal">
                    Puzzles, musical xylophones, and strategic games that reward hands-on curiosity and problem solving.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Compact Product Grid from Catalog (White card backgrounds) */}
        {products && products.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-serif text-xl sm:text-2xl font-normal text-[#202321]">
                Featured Wooden Creations
              </h3>
              <Link
                href="/shop?category=kids-toys"
                className="text-xs font-bold uppercase tracking-wider text-emerald-900 hover:underline flex items-center gap-1"
              >
                <span>View All 9 Wooden Toys</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              {products.slice(0, 4).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        )}

      </div>
    </section>
  );
}

