import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CheckCircle2, Sparkles, ShieldCheck } from "lucide-react";

export function EditorialSpotlight() {
  return (
    <section className="py-20 sm:py-24 bg-[#181B19] text-[#FAF8F4] overflow-hidden relative border-b border-stone-800">
      {/* Warm Ambient Backlight */}
      <div
        className="absolute top-1/2 left-0 -translate-y-1/2 w-[600px] h-[600px] pointer-events-none opacity-20"
        style={{
          background: "radial-gradient(circle, #C6A66B 0%, rgba(24, 27, 25, 0) 70%)",
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          {/* Left Column (6 Cols): Editorial Visual Composition */}
          <div className="lg:col-span-6 relative">
            <div className="relative aspect-[4/3] sm:aspect-[16/11] rounded-3xl overflow-hidden border border-stone-700/60 shadow-2xl bg-stone-900">
              <Image
                src="/assets/kids-play-nursery.jpg"
                alt="Ruha Aura Play & Wonder Studio"
                fill
                className="object-cover object-center brightness-95"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#181B19]/80 via-transparent to-transparent" />
            </div>

            {/* Overlapping Floating Frosted Card with Cutout */}
            <div className="absolute -bottom-6 -right-2 sm:-right-6 bg-stone-900/90 backdrop-blur-md rounded-2xl border border-stone-700/80 p-4 shadow-2xl max-w-xs hidden sm:flex items-center gap-3.5">
              <div className="relative w-14 h-14 rounded-xl bg-stone-800/80 shrink-0 overflow-hidden border border-stone-700">
                <Image
                  src="/assets/toys/hammer-cutout.png"
                  alt="5-in-1 Wooden Educational Toy"
                  fill
                  className="object-contain p-1"
                  sizes="56px"
                />
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-[#C6A66B] text-[10px] font-bold uppercase tracking-wider">
                  <Sparkles className="w-3 h-3" />
                  <span>Atelier Choice</span>
                </div>
                <p className="text-xs font-bold text-white mt-0.5">
                  5-in-1 Musical Xylophone
                </p>
                <span className="text-[11px] text-stone-300">₹999 • All Beech Wood</span>
              </div>
            </div>

            {/* Small Floating Assurance Pill */}
            <div className="absolute -top-3 left-4 sm:left-6 bg-stone-900/90 backdrop-blur-md rounded-full border border-stone-700 px-3.5 py-1.5 shadow-lg flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-[10px] font-bold tracking-wider uppercase text-stone-200">
                Certified Child-Safe
              </span>
            </div>
          </div>

          {/* Right Column (6 Cols): Editorial Copy & Focused CTA */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-stone-900 border border-stone-700 shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-[#C6A66B]" />
              <span className="text-[11px] font-bold tracking-widest uppercase text-[#C6A66B]">
                Editorial Showcase
              </span>
            </div>

            <h2 className="font-heading text-3xl sm:text-4xl xl:text-5xl font-normal leading-[1.18] tracking-tight text-white">
              The Play &amp; Wonder <br />
              <span className="italic font-serif text-[#C6A66B]">Collection</span>
            </h2>

            <p className="text-sm sm:text-base text-stone-300 font-light leading-relaxed">
              We believe everyday essentials should inspire delight. Whether it’s an eco-friendly wooden puzzle that builds motor confidence, a gentle floral claw clip that stays put without hair damage, or an 18K gold-tone necklace you never need to take off before bath time.
            </p>

            {/* Key Editorial Highlights */}
            <div className="space-y-3.5 pt-2">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#C6A66B] shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs sm:text-sm font-bold text-white block">
                    100% Solid Beech Wood &amp; Organic Finishes
                  </span>
                  <p className="text-xs text-stone-400 font-light">
                    Smoothly sanded bevelled edges, zero phthalates, non-toxic water-based paints.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#C6A66B] shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs sm:text-sm font-bold text-white block">
                    Anti-Tarnish 18K PVD Waterproof Coating
                  </span>
                  <p className="text-xs text-stone-400 font-light">
                    Sweat-proof, perfume-safe, and hypoallergenic stainless steel core.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#C6A66B] shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs sm:text-sm font-bold text-white block">
                    Gift-Ready Packaging with Handwritten Note
                  </span>
                  <p className="text-xs text-stone-400 font-light">
                    Delivered in warm ivory keepsake boxes with champagne ribbon.
                  </p>
                </div>
              </div>
            </div>

            {/* Focused Action */}
            <div className="pt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <Link
                href="/shop"
                className="px-8 py-3.5 rounded-xl bg-[#C6A66B] text-[#181B19] text-xs font-bold tracking-wider uppercase hover:bg-[#D5B880] transition-all flex items-center justify-center gap-2 group shadow-md"
              >
                <span>Shop The Collection</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>

              <Link
                href="/about"
                className="px-6 py-3.5 rounded-xl bg-transparent text-stone-300 border border-stone-700 text-xs font-semibold tracking-wider uppercase hover:text-white hover:border-stone-500 transition-all flex items-center justify-center"
              >
                Our Quality Standards
              </Link>
            </div>

          </div>

        </div>
      </div>
    </section>
  );
}

