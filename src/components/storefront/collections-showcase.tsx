"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Check } from "lucide-react";

const WORLDS = [
  {
    eyebrow: "THE HAIR EDIT",
    title: "Pretty little details",
    description:
      "Hand-finished claw clips, silk-satin scrunchies, and delicate pearl bows designed for snag-free, all-day comfort.",
    highlights: ["Snag-free hold", "Acetate & satin", "Feather-light feel"],
    href: "/shop?category=hair-accessories",
    cta: "Shop Hair Edit",
    image: "/products/catalog/category_accessories.webp",
    alt: "Toyque handcrafted hair clips and bows",
    cardBg: "bg-gradient-to-br from-[#FFE5EC] to-[#FFF5F8] border-[#FFB3C6]",
  },
  {
    eyebrow: "THE JEWELLERY EDIT",
    title: "Timeless sparkle",
    description:
      "Waterproof, 18K anti-tarnish studs, layered bracelets, and dainty pendants crafted to shimmer effortlessly from desk to dinner.",
    highlights: ["Anti-tarnish finish", "Skin-friendly", "Everyday elegance"],
    href: "/shop?category=jewellery",
    cta: "Shop Jewellery",
    image: "/products/catalog/RA-BR-01-cover.webp",
    alt: "Toyque anti-tarnish bracelet and jewellery",
    cardBg: "bg-gradient-to-br from-[#FFF8D6] to-[#FFFDF0] border-[#FFD166]",
  },
  {
    eyebrow: "FOR LITTLE HANDS",
    title: "Mindful play",
    description:
      "Natural solid beech wood puzzles, memory games, and sensory busy books finished with baby-safe, non-toxic water colours.",
    highlights: ["Solid natural wood", "Rounded safe edges", "Montessori inspired"],
    href: "/shop?category=kids-toys",
    cta: "Shop Kids' Toys",
    image: "/products/catalog/RA-TY-01-cover.webp",
    alt: "Toyque natural wooden sensory kids toys",
    cardBg: "bg-gradient-to-br from-[#D8F3DC] to-[#E6FCF5] border-[#52B788]",
  },
];

export function CollectionsShowcase() {
  return (
    <section
      className="py-12 md:py-16 px-4 sm:px-6 bg-white border-b border-[#EAE4DC]"
      id="collections-showcase"
    >
      <div className="max-w-[1300px] mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45 }}
          className="text-center max-w-2xl mx-auto mb-8 md:mb-10"
        >
          <span className="ref-eyebrow justify-center">SIGNATURE WORLDS</span>
          <h2
            style={{
              fontFamily: "var(--serif)",
              fontSize: "clamp(28px, 3.6vw, 40px)",
              color: "var(--plum)",
              margin: "0 0 8px",
            }}
          >
            Three little worlds, curated with care.
          </h2>
          <p className="text-sm text-[#6b635b]">
            Explore our signature hair accessories, anti-tarnish jewellery, and wooden toys built to delight.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {WORLDS.map((world, index) => (
            <motion.div
              key={world.eyebrow}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{
                duration: 0.45,
                delay: index * 0.1,
                ease: [0.16, 1, 0.3, 1],
              }}
              whileHover={{ y: -6 }}
              className="h-full"
            >
              <Link
                href={world.href}
                className={`group flex flex-col h-full rounded-2xl border border-[#EAE4DC] hover:border-[#C6A66B] overflow-hidden transition-all duration-300 hover:shadow-xl ${world.cardBg}`}
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-white">
                  <img
                    src={world.image}
                    alt={world.alt}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                </div>

                <div className="p-6 flex flex-col flex-1">
                  <span className="text-[10px] font-bold tracking-[0.16em] uppercase text-[#9d5d6e] mb-1.5">
                    {world.eyebrow}
                  </span>
                  <h3
                    className="text-2xl font-normal text-[#460329] mb-2"
                    style={{ fontFamily: "var(--serif)" }}
                  >
                    {world.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#6b635b] leading-relaxed mb-4">
                    {world.description}
                  </p>

                  <ul className="space-y-1.5 mb-5">
                    {world.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-center gap-2 text-xs font-medium text-[#2c1620]"
                      >
                        <Check className="w-3.5 h-3.5 text-[#460329] shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <span className="mt-auto inline-flex items-center gap-1.5 text-xs font-semibold text-[#460329] group-hover:translate-x-1.5 transition-transform duration-300">
                    <span>{world.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
