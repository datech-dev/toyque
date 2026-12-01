import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Sparkles, CheckCircle2 } from "lucide-react";
import { ProductCard } from "./product-card";

interface HairAccessoriesSectionProps {
  products: any[];
}

export function HairAccessoriesSection({ products }: HairAccessoriesSectionProps) {
  return (
    <section className="py-16 sm:py-20 bg-[#F7E8EC] border-b border-[#F0D5DC] text-[#202321] overflow-hidden relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/90 border border-[#873F55]/30 shadow-2xs mb-3">
              <Sparkles className="w-3.5 h-3.5 text-[#873F55]" />
              <span className="text-[11px] font-bold tracking-widest uppercase text-[#873F55]">
                Hair Accessories Atelier
              </span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal tracking-tight text-[#202321]">
              Gentle Hold, <span className="italic text-[#873F55]">Timeless Grace</span>
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-slate-700 font-normal max-w-xl leading-relaxed">
              Hand-tied silk scrunchies, delicate floral claw clips, and pastel bows engineered to hold securely without tension or hair snagging.
            </p>
          </div>

          <Link
            href="/shop?category=hair-clips"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#873F55] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#6e3245] transition-all shadow-xs self-start md:self-end"
          >
            <span>Explore Hair Edit (59)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Split Editorial Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center mb-12">
          {/* Left Editorial Visual (5 Cols) */}
          <div className="lg:col-span-5 relative">
            <div className="relative aspect-[4/5] rounded-3xl overflow-hidden bg-white border border-[#F0D5DC] shadow-md">
              <Image
                src="/assets/hair-edit-model.jpg"
                alt="Ruha Aura Gentle Hair Accessories"
                fill
                className="object-cover object-center"
                sizes="(max-width: 1024px) 100vw, 40vw"
              />
            </div>

            {/* Overlapping Floating Frosted Badge */}
            <div className="absolute -bottom-4 right-4 sm:right-6 bg-white/95 backdrop-blur-md rounded-2xl border border-[#F0D5DC] p-3.5 shadow-lg max-w-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#873F55] block">
                Snag-Free Elastic
              </span>
              <p className="text-xs font-bold text-[#202321] mt-0.5">
                Gentle on Fine &amp; Delicate Strands
              </p>
            </div>
          </div>

          {/* Right Narrative & Verified Standards (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-4">
              <h3 className="font-serif text-2xl sm:text-3xl font-normal text-[#202321]">
                Everyday styling without hair pull or headaches.
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed font-normal">
                Traditional plastic claws pinch sensitive scalps, and standard rubber elastics snap fragile hair strands. Every Ruha Aura piece is thoughtfully constructed with smooth acetate bevels and soft satin folds.
              </p>
            </div>

            {/* 3 Verified Quality Highlights */}
            <div className="space-y-3.5 pt-2">
              <div className="flex items-start gap-3 bg-white/70 p-3.5 rounded-2xl border border-[#F0D5DC]">
                <CheckCircle2 className="w-5 h-5 text-[#873F55] shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs sm:text-sm font-bold text-[#202321] block">
                    Scalp-Friendly Rounded Teeth
                  </span>
                  <p className="text-xs text-slate-600 font-normal">
                    Curved claw tips eliminate sharp pressure points, holding thick and thin hair alike without tension headaches.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-white/70 p-3.5 rounded-2xl border border-[#F0D5DC]">
                <CheckCircle2 className="w-5 h-5 text-[#873F55] shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs sm:text-sm font-bold text-[#202321] block">
                    High-Grade Mulberry Satin
                  </span>
                  <p className="text-xs text-slate-600 font-normal">
                    Frictionless silk gliding protects natural curl patterns and minimizes morning bedhead breakage.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-white/70 p-3.5 rounded-2xl border border-[#F0D5DC]">
                <CheckCircle2 className="w-5 h-5 text-[#873F55] shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs sm:text-sm font-bold text-[#202321] block">
                    Heavy-Duty Stainless Steel Springs
                  </span>
                  <p className="text-xs text-slate-600 font-normal">
                    High-tension springs stay securely aligned through months of active daily wear.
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
                Featured Hair Pieces
              </h3>
              <Link
                href="/shop?category=hair-clips"
                className="text-xs font-bold uppercase tracking-wider text-[#873F55] hover:underline flex items-center gap-1"
              >
                <span>View All 59 Hair Accessories</span>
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

