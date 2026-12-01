"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check } from "lucide-react";

export function KeepsakesAndPlay() {
  return (
    <>
      {/* 1. SIGNATURE CAPSULES (EVERYDAY KEEPSAKES) */}
      <section className="keepsakes-section" id="keepsakes">
        <div className="keepsakes-header">
          <span className="ref-eyebrow justify-center">SIGNATURE CAPSULES</span>
          <h2>Lovely layers, everyday.</h2>
          <p>
            Effortless jewellery, clips, and silk essentials designed to mix, match, and repeat.
          </p>
        </div>

        <div className="keepsakes-grid">
          {/* Card 1: Handcrafted Clip Sets */}
          <Link
            href="/shop?category=hair-clips"
            className="keepsake-card"
          >
            <div className="keepsake-image">
              <img
                src="https://media.yentto.com/product/01a1b167-8b12-73c3-9795-dfc96b71eaee/cover_1793977692608.jpg"
                alt="Handcrafted Floral Hair Clip Sets"
                width={600}
                height={570}
                loading="lazy"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = "/assets/hero-flatlay.jpg";
                }}
              />
            </div>
            <div className="keepsake-body">
              <h3>Handcrafted Clip Sets</h3>
              <p>Artisanal fabric florets and secure snaps for effortless daily hairstyles.</p>
              <span className="keepsake-link">
                Explore clip sets <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>

          {/* Card 2: Stud & Earring Sets */}
          <Link
            href="/shop?category=earrings"
            className="keepsake-card"
          >
            <div className="keepsake-image">
              <img
                src="https://media.yentto.com/products/ruha_aura/raec-27-1.webp"
                alt="Minimalist Stud and Earring Sets"
                width={600}
                height={570}
                loading="lazy"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = "/assets/hero-flatlay.jpg";
                }}
              />
            </div>
            <div className="keepsake-body">
              <h3>Stud &amp; Earring Sets</h3>
              <p>Curated capsules of anti-tarnish studs for mix-and-match ear curation.</p>
              <span className="keepsake-link">
                Explore jewellery <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>

          {/* Card 3: Cloud-Soft Scrunchies */}
          <Link
            href="/shop?category=scrunchies"
            className="keepsake-card"
          >
            <div className="keepsake-image">
              <img
                src="https://media.yentto.com/products/ruha_aura/raha49-1.webp"
                alt="Cloud-Soft Satin Scrunchies"
                width={600}
                height={570}
                loading="lazy"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = "/assets/hero-flatlay.jpg";
                }}
              />
            </div>
            <div className="keepsake-body">
              <h3>Cloud-Soft Scrunchies</h3>
              <p>Premium silk-satin elastics designed to glide smoothly and prevent breakage.</p>
              <span className="keepsake-link">
                Explore scrunchies <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* 2. COMPACT KIDS' PLAY SPOTLIGHT */}
      <section className="kids-play-editorial compact-play-section" id="toys">
        <div className="compact-play-inner">
          <div className="compact-play-copy">
            <span className="ref-eyebrow">FOR LITTLE HANDS</span>
            <h2
              style={{
                fontFamily: "var(--serif)",
                fontSize: "clamp(30px, 4vw, 42px)",
                color: "var(--plum)",
                margin: "8px 0 16px",
              }}
            >
              Mindful play for little hands.
            </h2>
            <p
              style={{
                fontSize: "14px",
                lineHeight: "1.65",
                color: "var(--warm-gray)",
                marginBottom: "20px",
              }}
            >
              Made from natural beech wood, baby-safe non-toxic finishes, and Montessori-inspired textures. Beautiful toys designed to nurture coordination, curiosity, and imaginative storytelling.
            </p>

            <ul className="editorial-checklist" style={{ marginBottom: "24px" }}>
              <li>
                <Check className="w-4.5 h-4.5 text-[#460329]" />
                <span>100% natural solid wood &amp; food-grade water colours</span>
              </li>
              <li>
                <Check className="w-4.5 h-4.5 text-[#460329]" />
                <span>Soft rounded corners tested for baby-safe hands</span>
              </li>
              <li>
                <Check className="w-4.5 h-4.5 text-[#460329]" />
                <span>Montessori-inspired sensory learning and fine motor skills</span>
              </li>
            </ul>

            <Link href="/shop?category=kids-toys" className="button-plum">
              <span>Explore toys collection</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* 3 Compact Toy Pills on Right Side */}
          <div className="compact-play-cards">
            <Link href="/shop?category=kids-toys" className="compact-toy-pill">
              <Image
                src="/assets/toys/hammer.png"
                alt="5-in-1 Hammer Toy"
                width={76}
                height={76}
                loading="lazy"
              />
              <div className="compact-toy-info">
                <span className="compact-toy-title">5-in-1 Hammer Toy</span>
                <span className="compact-toy-price">₹499 · Sensory Bench</span>
              </div>
            </Link>

            <Link href="/shop?category=kids-toys" className="compact-toy-pill">
              <Image
                src="/assets/toys/weather.png"
                alt="Weather Busy Book"
                width={76}
                height={76}
                loading="lazy"
              />
              <div className="compact-toy-info">
                <span className="compact-toy-title">Weather Busy Book</span>
                <span className="compact-toy-price">₹549 · Montessori Felt</span>
              </div>
            </Link>

            <Link href="/shop?category=kids-toys" className="compact-toy-pill">
              <Image
                src="/assets/toys/chess.png"
                alt="Memory Chess"
                width={76}
                height={76}
                loading="lazy"
              />
              <div className="compact-toy-info">
                <span className="compact-toy-title">Memory Chess Game</span>
                <span className="compact-toy-price">₹499 · Solid Wood</span>
              </div>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
