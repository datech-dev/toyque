import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Sparkles } from "lucide-react";

interface CategoryPillar {
  title: string;
  subtitle: string;
  description: string;
  tag: string;
  itemCount: string;
  image: string;
  href: string;
}

const PILLARS: CategoryPillar[] = [
  {
    title: "Children’s Toys",
    subtitle: "Montessori & Wooden Wonders",
    description:
      "Natural beechwood xylophones, sensory puzzles, and developmental toys crafted with non-toxic, child-safe finishes.",
    tag: "100% Non-Toxic",
    itemCount: "9 Curated Toys",
    image: "/assets/toys/cat-puzzle.png",
    href: "/shop?category=kids-toys",
  },
  {
    title: "Hair Accessories",
    subtitle: "Snag-Free & Hand-Tied",
    description:
      "Delicate floral claw clips, satin scrunchies, and velvet bows designed for gentle all-day wear without hair pull.",
    tag: "Gentle Hold",
    itemCount: "59 Delicate Pieces",
    image: "/assets/products/tulip.jpg",
    href: "/shop?category=hair-clips",
  },
  {
    title: "Waterproof Jewellery",
    subtitle: "18K PVD Anti-Tarnish",
    description:
      "Hypoallergenic, water-resistant floral studs, timeless pendant chains, and rings crafted for everyday luxury.",
    tag: "Anti-Tarnish",
    itemCount: "151 Timeless Styles",
    image: "/assets/products/golden.jpg",
    href: "/shop?category=earrings",
  },
];

export function CategoryPillars() {
  return (
    <section className="py-16 sm:py-20 bg-[#FAF8F4] border-b border-[#EAE4DC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#EAE4DC] shadow-2xs mb-4">
            <Sparkles className="w-3.5 h-3.5 text-[#B38B45]" />
            <span className="text-[11px] font-bold tracking-widest uppercase text-[#202321]">
              Curated Ateliers
            </span>
          </div>
          <h2 className="font-heading text-3xl sm:text-4xl font-normal tracking-tight text-[#202321]">
            Three Worlds of <span className="italic font-serif text-[#B38B45]">Delight</span>
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600 font-normal">
            Thoughtfully separated collections for curious little minds, delicate hair styling, and radiant daily jewellery.
          </p>
        </div>

        {/* 3 Pillars Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          {PILLARS.map((pillar) => (
            <Link
              key={pillar.title}
              href={pillar.href}
              className="group relative flex flex-col bg-white rounded-3xl border border-[#EAE4DC] overflow-hidden hover:border-[#C6A66B] hover:shadow-xl transition-all duration-300"
            >
              {/* Image Stage */}
              <div className="relative w-full aspect-[4/3] bg-gradient-to-b from-[#FAF8F4] to-stone-100 overflow-hidden">
                <Image
                  src={pillar.image}
                  alt={pillar.title}
                  fill
                  className="object-contain p-6 group-hover:scale-105 transition-transform duration-500"
                  sizes="(max-width: 768px) 100vw, 33vw"
                />

                {/* Badge Pills */}
                <div className="absolute top-4 left-4 flex flex-col gap-1.5 items-start">
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/90 backdrop-blur-xs text-[#202321] border border-[#EAE4DC] shadow-xs">
                    {pillar.tag}
                  </span>
                </div>

                <div className="absolute top-4 right-4">
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold text-[#B38B45] bg-[#FAF8F4]/90 border border-[#EAE4DC]">
                    {pillar.itemCount}
                  </span>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#B38B45] block mb-1">
                    {pillar.subtitle}
                  </span>
                  <h3 className="font-heading text-xl sm:text-2xl font-bold text-[#202321] group-hover:text-[#B38B45] transition-colors">
                    {pillar.title}
                  </h3>
                  <p className="mt-2.5 text-xs sm:text-sm text-slate-600 line-clamp-3 leading-relaxed">
                    {pillar.description}
                  </p>
                </div>

                {/* Card Action Link */}
                <div className="mt-6 pt-4 border-t border-[#F0ECE6] flex items-center justify-between">
                  <span className="text-xs font-bold tracking-wider uppercase text-[#202321] group-hover:text-[#B38B45] transition-colors">
                    Explore Collection
                  </span>
                  <div className="w-8 h-8 rounded-full bg-[#FAF8F4] border border-[#EAE4DC] flex items-center justify-center group-hover:bg-[#202321] group-hover:border-[#202321] group-hover:text-white transition-all">
                    <ArrowRight className="w-4 h-4 text-[#B38B45] group-hover:text-white transition-colors" />
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

