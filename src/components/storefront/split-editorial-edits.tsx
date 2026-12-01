"use client";

import Link from "next/link";
import Image from "next/image";
import { Check, ArrowRight } from "lucide-react";

export function SplitEditorialEdits() {
  return (
    <>
      {/* 1. THE HAIR EDIT BANNER */}
      <section className="split-editorial" id="hair-edit">
        <div className="editorial-inner">
          {/* Media with Capsule Arch & Circular Stamp Badge */}
          <div className="editorial-media">
            <div className="capsule-photo">
              <Image
                src="/assets/hair-edit-model.jpg"
                alt="Model wearing handcrafted velvet bow hair clip"
                width={800}
                height={980}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </div>
            <div className="stamp-badge stamp-badge-hair" aria-hidden="true">
              <span>the hair edit</span>
              <em>
                touches of
                <br />
                lovely
              </em>
            </div>
          </div>

          {/* Copy Column */}
          <div className="editorial-copy">
            <span className="ref-eyebrow">THE HAIR EDIT</span>
            <h2>
              Pretty little details.
              <br />
              <em>Endless possibilities.</em>
            </h2>
            <p>
              From effortless everyday claw clips to statement silk bows that elevate any outfit. Hand-finished with premium finishes, designed to be kind to your hair and delightful to wear from morning until night.
            </p>

            <ul className="editorial-checklist">
              <li>
                <Check className="w-4.5 h-4.5" />
                <span>Gentle, snag-free hold for delicate and thick hair alike</span>
              </li>
              <li>
                <Check className="w-4.5 h-4.5" />
                <span>Hand-selected artisanal ribbons, pearls, and acetate</span>
              </li>
              <li>
                <Check className="w-4.5 h-4.5" />
                <span>Feather-light weight engineered for all-day comfort</span>
              </li>
            </ul>

            <Link href="/shop?category=hair-clips" className="button-plum">
              <span>Shop the hair edit</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 2. THE JEWELLERY EDIT BANNER */}
      <section className="split-editorial" id="jewellery-edit" style={{ background: "#faf4ed" }}>
        <div className="editorial-inner reverse-layout">
          {/* Media with Capsule Arch & Stamp Badge (Reversed to right side on desktop) */}
          <div className="editorial-media">
            <div className="capsule-photo">
              <img
                src="https://media.yentto.com/products/ruha_aura/raec-27-1.webp"
                alt="Ruha Aura Artisanal Stud and Earring Set"
                width={800}
                height={980}
                className="w-full h-full object-cover"
                loading="lazy"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = "/assets/hero-flatlay.jpg";
                }}
              />
            </div>
            <div className="stamp-badge stamp-badge-jewellery" aria-hidden="true">
              <span>the jewellery edit</span>
              <em>
                timeless artisanal
                <br />
                designs
              </em>
            </div>
          </div>

          {/* Copy Column */}
          <div className="editorial-copy">
            <span className="ref-eyebrow">THE JEWELLERY EDIT</span>
            <h2>
              Timeless sparkle.
              <br />
              <em>Curated for everyday grace.</em>
            </h2>
            <p>
              Explore our signature jewellery collection &mdash; from minimalist anti-tarnish studs and delicate pearl wreaths to vibrant festive sets. Hypoallergenic, featherlight, and crafted to shimmer effortlessly from desk to dinner.
            </p>

            <ul className="editorial-checklist">
              <li>
                <Check className="w-4.5 h-4.5" />
                <span>Anti-tarnish, skin-friendly &amp; hypoallergenic finishes</span>
              </li>
              <li>
                <Check className="w-4.5 h-4.5" />
                <span>Curated styles: daily studs, floral wreaths, and drop earrings</span>
              </li>
              <li>
                <Check className="w-4.5 h-4.5" />
                <span>Curated in coordinated sets perfect for mindful gifting</span>
              </li>
            </ul>

            <Link href="/shop?category=earrings" className="button-plum">
              <span>Explore jewellery collection</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
