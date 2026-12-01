import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Sparkles, CheckCircle2 } from "lucide-react";
import { ProductCard } from "./product-card";

interface JewellerySectionProps {
  products: any[];
}

export function JewellerySection({ products }: JewellerySectionProps) {
  return (
    <section className="py-16 sm:py-20 bg-[#202321] border-b border-stone-800 text-[#FAF8F4] overflow-hidden relative">
      {/* Warm Ambient Radial Glow */}
      <div
        className="absolute top-1/2 left-0 -translate-y-1/2 w-[600px] h-[600px] pointer-events-none opacity-20"
        style={{
          background: "radial-gradient(circle, #C6A66B 0%, rgba(32, 35, 33, 0) 70%)",
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-stone-900 border border-stone-700 shadow-2xs mb-3">
              <Sparkles className="w-3.5 h-3.5 text-[#C6A66B]" />
              <span className="text-[11px] font-bold tracking-widest uppercase text-[#C6A66B]">
                Jewellery Atelier
              </span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal tracking-tight text-white">
              18K Gold Glow Made for <span className="italic text-[#C6A66B]">Daily Living</span>
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-stone-300 font-light max-w-xl leading-relaxed">
              Waterproof, perfume-resistant, and hypoallergenic floral studs, timeless pendant chains, and rings you never need to take off.
            </p>
          </div>

          <Link
            href="/shop?category=earrings"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C6A66B] text-[#181B19] text-xs font-bold uppercase tracking-wider hover:bg-[#d8b87d] transition-all shadow-md self-start md:self-end"
          >
            <span>Explore Jewellery (151)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Split Editorial Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center mb-12">
          {/* Left Editorial Visual (5 Cols) */}
          <div className="lg:col-span-5 relative">
            <div className="relative aspect-[4/5] rounded-3xl overflow-hidden bg-stone-900 border border-stone-700/80 shadow-2xl">
              <Image
                src="/assets/products/golden.jpg"
                alt="Ruha Aura 18K Anti-Tarnish Jewellery"
                fill
                className="object-cover object-center brightness-95"
                sizes="(max-width: 1024px) 100vw, 40vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#202321]/70 via-transparent to-transparent" />
            </div>

            {/* Overlapping Floating Frosted Badge */}
            <div className="absolute -bottom-4 right-4 sm:right-6 bg-stone-900/95 backdrop-blur-md rounded-2xl border border-stone-700 p-3.5 shadow-2xl max-w-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#C6A66B] block">
                18K Vacuum PVD Plating
              </span>
              <p className="text-xs font-bold text-white mt-0.5">
                Waterproof &bull; Shower &amp; Swim Safe
              </p>
            </div>
          </div>

          {/* Right Narrative & Verified Standards (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-4">
              <h3 className="font-serif text-2xl sm:text-3xl font-normal text-white">
                Luxury that endures daily showers, sea water, and perfumes.
              </h3>
              <p className="text-sm text-stone-300 leading-relaxed font-light">
                Fine jewelry that tarnishes after three wears does not belong in modern everyday life. Our pieces use advanced vacuum physical vapor deposition (PVD) to bond 18K gold directly onto hypoallergenic surgical steel.
              </p>
            </div>

            {/* 3 Verified Quality Highlights */}
            <div className="space-y-3.5 pt-2">
              <div className="flex items-start gap-3 bg-stone-900/80 p-3.5 rounded-2xl border border-stone-800">
                <CheckCircle2 className="w-5 h-5 text-[#C6A66B] shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs sm:text-sm font-bold text-white block">
                    10x Thicker 18K Vacuum PVD Plating
                  </span>
                  <p className="text-xs text-stone-400 font-light">
                    Sweat-proof and resistant to tap chlorine, seawater, and daily soaps without peeling or green discoloration.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-stone-900/80 p-3.5 rounded-2xl border border-stone-800">
                <CheckCircle2 className="w-5 h-5 text-[#C6A66B] shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs sm:text-sm font-bold text-white block">
                    316L Surgical Stainless Steel Core
                  </span>
                  <p className="text-xs text-stone-400 font-light">
                    100% nickel-free and lead-free; completely safe for sensitive ears and everyday skin contact.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-stone-900/80 p-3.5 rounded-2xl border border-stone-800">
                <CheckCircle2 className="w-5 h-5 text-[#C6A66B] shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs sm:text-sm font-bold text-white block">
                    Velvet Keepsake Box Packaging
                  </span>
                  <p className="text-xs text-stone-400 font-light">
                    Delivered in warm ivory keepsake gift packaging with soft micro-suede travel pouch.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Compact Product Grid from Catalog (White card surfaces with dark context) */}
        {products && products.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-serif text-xl sm:text-2xl font-normal text-white">
                Featured 18K Pieces
              </h3>
              <Link
                href="/shop?category=earrings"
                className="text-xs font-bold uppercase tracking-wider text-[#C6A66B] hover:underline flex items-center gap-1"
              >
                <span>View All 151 Jewellery Styles</span>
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

