import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Sparkles } from "lucide-react";

interface BrandStoryProps {
  heading?: string;
  text1?: string;
  text2?: string;
  ctaText?: string;
  ctaLink?: string;
  image?: string;
}

export function BrandStory({
  heading = "More Than Fashion. A Way of Expression.",
  text1 = "Rooted in Chennai's revered textile heritage, AAZHI was founded on an uncompromising devotion to authentic craft, pure silk textures, and sculptural silhouettes.",
  text2 = "From delicate zardosi and aari hand-embroidery to master-tailored bridal blouses and pure Kanchipuram sarees, every creation is an heirloom piece crafted to honour the wearer's individuality.",
  ctaText = "DISCOVER OUR STORY",
  ctaLink = "/about",
  image = "https://images.unsplash.com/photo-1596783074418-c999c853114d?w=1000&q=85",
}: BrandStoryProps) {
  return (
    <section className="py-24 bg-[#E9DFD1]/40 border-b border-[#927B6B]/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Asymmetric Imagery Left */}
          <div className="lg:col-span-5 relative">
            <div className="relative h-[480px] sm:h-[560px] rounded-lg overflow-hidden bg-[#352A24] shadow-xl">
              <Image
                src={image}
                alt="AAZHI Atelier Craftsmanship"
                fill
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover object-center transition-transform duration-1000 ease-out hover:scale-105"
              />
              <div className="absolute inset-0 bg-[#352A24]/10" />
            </div>

            {/* Floating Atelier Badge */}
            <div className="hidden sm:block absolute -bottom-6 -right-6 bg-[#F5F0E8] p-5 rounded-lg border border-[#927B6B]/30 shadow-xl max-w-xs">
              <div className="flex items-center gap-2 text-[#713D45] text-xs font-semibold uppercase tracking-widest font-sans">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Bespoke Atelier</span>
              </div>
              <p className="text-xs text-[#806C59] mt-1 font-light">
                Handcrafted with pure silk threads, artisanal zardosi & heritage korvai weaves.
              </p>
            </div>
          </div>

          {/* Editorial Content Right */}
          <div className="lg:col-span-7 space-y-6 lg:pl-6">
            <div className="space-y-2">
              <span className="text-xs uppercase tracking-[0.3em] text-[#806C59] font-medium font-sans block">
                The Philosophy
              </span>
              <h2 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-normal text-[#352A24] leading-[1.15]">
                {heading}
              </h2>
            </div>

            <div className="w-16 h-px bg-[#713D45]" />

            <div className="space-y-4 text-sm sm:text-base text-[#806C59] font-light leading-relaxed">
              <p>{text1}</p>
              <p>{text2}</p>
            </div>

            <div className="pt-4">
              <Link
                href={ctaLink}
                className="group inline-flex items-center gap-3 bg-[#352A24] text-[#F5F0E8] px-8 py-3.5 text-xs font-semibold tracking-[0.2em] uppercase transition-all duration-300 hover:bg-[#713D45] hover:text-white"
              >
                <span>{ctaText}</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

