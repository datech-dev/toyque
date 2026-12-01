"use client";

import Link from "next/link";
import { motion } from "framer-motion";

interface CategoryBubbleItem {
  label: string;
  href: string;
  image: string;
  alt: string;
}

const BUBBLES: CategoryBubbleItem[] = [
  {
    label: "Stud Earrings",
    href: "/shop?category=earrings",
    image: "/products/catalog/RA-ER-01-cover.webp",
    alt: "Stud Earrings Sets",
  },
  {
    label: "Hair Clips",
    href: "/shop?category=hair-clips",
    image: "/products/catalog/RA-CL-11-cover.webp",
    alt: "Hair Claw Clips collection",
  },
  {
    label: "Necklaces",
    href: "/shop?category=necklaces-pendants",
    image: "/products/catalog/RA-NK-01-cover.webp",
    alt: "Anti-tarnish pendant necklaces",
  },
  {
    label: "Bracelets",
    href: "/shop?category=bracelets-bangles",
    image: "/products/catalog/RA-BR-01-cover.webp",
    alt: "Anti-tarnish bracelets and bangles",
  },
  {
    label: "Silk Scrunchies",
    href: "/shop?category=scrunchies",
    image: "/products/catalog/RA-SC-01-cover.webp",
    alt: "Satin Scrunchies collection",
  },
  {
    label: "Kids' Toys",
    href: "/shop?category=kids-toys",
    image: "/products/catalog/RA-TY-01-cover.webp",
    alt: "Kids' toys collection",
  },
];

export function CategoryBubbles() {
  return (
    <section className="category-bubbles-section" id="categories">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.5 }}
        className="category-bubbles-header"
      >
        <span className="ref-eyebrow justify-center">EXPLORE OUR COLLECTIONS</span>
        <h2>A little something for everyone.</h2>
        <p>Curated treasures crafted to elevate your style and brighten their play.</p>
      </motion.div>

      <div className="bubbles-wrap">
        {BUBBLES.map((bubble, index) => (
          <motion.div
            key={bubble.label}
            initial={{ opacity: 0, y: 20, scale: 0.94 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{
              duration: 0.4,
              delay: index * 0.05,
              ease: [0.16, 1, 0.3, 1],
            }}
            whileHover={{ y: -6, scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
          >
            <Link
              href={bubble.href}
              className="bubble-item"
              data-bubble-category={bubble.label}
            >
              <div className="bubble-avatar">
                <img
                  src={bubble.image}
                  alt={bubble.alt}
                  width={92}
                  height={92}
                />
              </div>
              <span className="bubble-label">{bubble.label}</span>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
