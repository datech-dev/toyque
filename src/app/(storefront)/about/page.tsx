import Image from "next/image";
import Link from "next/link";
import { Sparkles, Scissors, Heart, ArrowRight } from "lucide-react";

export const metadata = {
  title: "About Our Atelier & Craftsmanship | AAZHI",
  description: "Learn about AAZHI's heritage craftsmanship, pure handloom silks, and bespoke bridal tailoring based in Chennai.",
};

export default function AboutPage() {
  return (
    <div className="bg-[#F5F0E8] min-h-screen py-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="text-xs uppercase tracking-[0.3em] text-[#806C59] font-medium font-sans block">
            The Atelier Story
          </span>
          <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-normal text-[#352A24] tracking-tight">
            Tradition, Handcrafted with Soul.
          </h1>
          <div className="w-16 h-px bg-[#713D45] mx-auto mt-4" />
        </div>

        {/* Hero Editorial Image */}
        <div className="relative h-[420px] sm:h-[520px] rounded-xl overflow-hidden shadow-xl bg-[#352A24]">
          <Image
            src="https://images.unsplash.com/photo-1596783074418-c999c853114d?w=1400&q=85"
            alt="AAZHI Atelier Chennai"
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-[#352A24]/20" />
        </div>

        {/* Narrative Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 text-sm text-[#806C59] font-light leading-relaxed">
          <div className="space-y-4">
            <h2 className="font-heading text-2xl font-normal text-[#352A24]">
              Rooted in Chennai&apos;s Textile Heart
            </h2>
            <p>
              AAZHI was established with a singular vision: to honour South India&apos;s extraordinary textile legacy while sculpting modern, contemporary silhouettes for the discerning woman.
            </p>
            <p>
              Located on TTK Road in Alwarpet, our studio brings together master pattern-makers, traditional zardosi artisans, and handloom weavers from Kanchipuram, Chanderi, and Banaras.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="font-heading text-2xl font-normal text-[#352A24]">
              The Bespoke Philosophy
            </h2>
            <p>
              We reject mass production and fleeting trends. Every bridal blouse, customized kurti, and silk saree is tailored to individual measurements with generous inner margins and hand-finished hems.
            </p>
            <p>
              Whether it is an intricate peacock zardosi border or a handwoven gold tissue drape, our creations are designed to be treasured as heirlooms passed across generations.
            </p>
          </div>
        </div>

        {/* Values Pillar Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-[#927B6B]/20">
          <div className="p-6 bg-white rounded-lg border border-[#927B6B]/20 shadow-sm space-y-2">
            <Sparkles className="w-6 h-6 text-[#713D45]" />
            <h3 className="font-heading text-lg font-semibold text-[#352A24]">
              Pure Silk Certification
            </h3>
            <p className="text-xs text-[#806C59] font-light">
              Only authentic raw silk, Kanchipuram mulberry silk, and hand-loomed textiles are curated.
            </p>
          </div>

          <div className="p-6 bg-white rounded-lg border border-[#927B6B]/20 shadow-sm space-y-2">
            <Scissors className="w-6 h-6 text-[#713D45]" />
            <h3 className="font-heading text-lg font-semibold text-[#352A24]">
              Master Pattern Cut
            </h3>
            <p className="text-xs text-[#806C59] font-light">
              Precision 10-point measurement templates guaranteeing a glove-like contour and comfortable fit.
            </p>
          </div>

          <div className="p-6 bg-white rounded-lg border border-[#927B6B]/20 shadow-sm space-y-2">
            <Heart className="w-6 h-6 text-[#713D45]" />
            <h3 className="font-heading text-lg font-semibold text-[#352A24]">
              Artisan Sustenance
            </h3>
            <p className="text-xs text-[#806C59] font-light">
              Supporting traditional embroiderers and weavers through ethical studio partnerships.
            </p>
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="text-center pt-8">
          <Link
            href="/shop"
            className="inline-flex items-center gap-3 bg-[#713D45] text-white px-8 py-3.5 text-xs font-semibold tracking-widest uppercase rounded shadow hover:bg-[#713D45]/90 transition-colors"
          >
            <span>Explore Our Creations</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

