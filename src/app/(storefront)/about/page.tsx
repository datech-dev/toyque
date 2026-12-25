import Image from "next/image";
import Link from "next/link";
import { Sparkles, ShieldCheck, Heart, ArrowRight } from "lucide-react";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "About Toyque | Child-Safe Toys & Joyful Gifting India",
  description:
    "Learn about Toyque's commitment to safe, non-toxic wooden toys, sensory puzzles, hair accessories, and playful gifts crafted for kids across India.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <div className="bg-[#FDFBF7] min-h-screen py-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="text-xs uppercase tracking-[0.3em] text-[#6B7280] font-medium font-sans block">
            The Toyque Story
          </span>
          <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-normal text-[#1F2421] tracking-tight">
            Curating Joy, Wonder & Everyday Sparkle.
          </h1>
          <div className="w-16 h-px bg-[#1F2421] mx-auto mt-4" />
        </div>

        {/* Hero Editorial Image */}
        <div className="relative h-[420px] sm:h-[520px] rounded-xl overflow-hidden shadow-xl bg-[#1F2421]">
          <Image
            src="/products/catalog/brand_story.webp"
            alt="Toyque Children's Collection"
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-[#1F2421]/10" />
        </div>

        {/* Narrative Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 text-sm text-[#6B7280] font-light leading-relaxed">
          <div className="space-y-4">
            <h2 className="font-heading text-2xl font-normal text-[#1F2421]">
              Playful Luxury for Growing Smiles
            </h2>
            <p>
              Toyque was born from a simple conviction: childhood should be filled with wholesome joy, tactile discovery, and whimsical beauty.
            </p>
            <p>
              From handcrafted wooden developmental puzzles to tactile sensory playthings and joyful gift sets, every product in our collection is curated with love and obsessive attention to quality.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="font-heading text-2xl font-normal text-[#1F2421]">
              Safety, Craft & Timeless Charm
            </h2>
            <p>
              We believe everyday playthings and accessories should withstand the boundless energy of growing little ones. That is why our toys use certified non-toxic paints, smooth organic wood, and rounded corners.
            </p>
            <p>
              Whether you are curating birthday return hampers or gifting a timeless keepsake, Toyque turns simple moments into cherished memories.
            </p>
          </div>
        </div>

        {/* Values Pillar Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-[#EAE4DC]">
          <div className="p-6 bg-white rounded-lg border border-[#EAE4DC] shadow-sm space-y-2">
            <ShieldCheck className="w-6 h-6 text-[#9A6B00]" />
            <h3 className="font-heading text-lg font-semibold text-[#1F2421]">
              100% Child-Safe Materials
            </h3>
            <p className="text-xs text-[#6B7280] font-light">
              Every toy complies with stringent child-safe standards and BPA-free finishes.
            </p>
          </div>

          <div className="p-6 bg-white rounded-lg border border-[#EAE4DC] shadow-sm space-y-2">
            <Sparkles className="w-6 h-6 text-[#9A6B00]" />
            <h3 className="font-heading text-lg font-semibold text-[#1F2421]">
              Handcrafted Charm
            </h3>
            <p className="text-xs text-[#6B7280] font-light">
              Intricately detailed wooden puzzles, sensory sets, and playful gifts that spark curiosity.
            </p>
          </div>

          <div className="p-6 bg-white rounded-lg border border-[#EAE4DC] shadow-sm space-y-2">
            <Heart className="w-6 h-6 text-[#9A6B00]" />
            <h3 className="font-heading text-lg font-semibold text-[#1F2421]">
              Curated with Care
            </h3>
            <p className="text-xs text-[#6B7280] font-light">
              Thoughtful gifting and quick dispatch so every celebration arrives right on time.
            </p>
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="text-center pt-8">
          <Link
            href="/shop"
            className="inline-flex items-center gap-3 bg-[#1F2421] text-white px-8 py-3.5 text-xs font-semibold tracking-widest uppercase rounded shadow hover:bg-[#1F2421]/90 transition-colors"
          >
            <span>Explore The Collection</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
