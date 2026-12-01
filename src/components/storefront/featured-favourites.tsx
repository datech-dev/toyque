"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, ArrowRight } from "lucide-react";
import { useCart } from "@/context/cart-context";
import { useWishlist } from "@/context/wishlist-context";
import { toast } from "sonner";

export interface ShowcaseProductItem {
  id: string;
  name: string;
  sku: string;
  price: number;
  salePrice?: number | null;
  primaryImage: string;
  secondaryImage?: string | null;
  category?: { name: string; slug: string } | null;
  availableQuantity: number;
}

export interface ShowcaseTabsData {
  all: ShowcaseProductItem[];
  jewellery: ShowcaseProductItem[];
  accessories: ShowcaseProductItem[];
  toys: ShowcaseProductItem[];
  sets: ShowcaseProductItem[];
}

interface FeaturedFavouritesProps {
  showcase?: ShowcaseTabsData;
  products?: ShowcaseProductItem[];
}

const TABS = [
  { id: "all", label: "All the lovely things", ctaLabel: "Explore all favourites", href: "/shop" },
  { id: "jewellery", label: "Jewellery", ctaLabel: "Explore jewellery", href: "/shop?category=jewellery" },
  { id: "accessories", label: "Hair accessories", ctaLabel: "Explore hair accessories", href: "/shop?category=hair-accessories" },
  { id: "toys", label: "Kids' toys", ctaLabel: "Explore kids' toys", href: "/shop?category=kids-toys" },
  { id: "sets", label: "Gift sets", ctaLabel: "Explore gift sets", href: "/shop?category=sets-combos" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const JEWELLERY_SLUGS = new Set(["earrings", "bracelets-bangles", "rings", "necklaces-pendants"]);
const HAIR_SLUGS = new Set(["hair-clips", "scrunchies", "bow-collection"]);
const TOYS_SLUGS = new Set(["kids-toys"]);
const SETS_SLUGS = new Set(["sets-combos"]);

export function FeaturedFavourites({ showcase, products = [] }: FeaturedFavouritesProps) {
  const [activeTab, setActiveTab] = useState<TabId>("all");
  const { addItem, openCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();

  const resolveTabProducts = (tab: TabId): ShowcaseProductItem[] => {
    if (showcase && showcase[tab]) {
      return showcase[tab];
    }

    return products.filter((p) => {
      if (tab === "all") return true;
      const slug = p.category?.slug?.toLowerCase() || "";
      if (tab === "jewellery") return JEWELLERY_SLUGS.has(slug);
      if (tab === "accessories") return HAIR_SLUGS.has(slug);
      if (tab === "toys") return TOYS_SLUGS.has(slug);
      if (tab === "sets") return SETS_SLUGS.has(slug);
      return true;
    });
  };

  const activeMeta = TABS.find((t) => t.id === activeTab) || TABS[0];
  const displayProducts = resolveTabProducts(activeTab).slice(0, 4);

  const handleQuickAdd = (p: ShowcaseProductItem, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (p.availableQuantity <= 0) return;

    addItem({
      productId: p.id,
      sku: p.sku || p.id,
      name: p.name,
      price: p.price,
      salePrice: p.salePrice || null,
      image: p.primaryImage,
      quantity: 1,
      availableStock: Math.max(1, p.availableQuantity),
    });
    toast.success(`Added ${p.name} to your bag`);
    openCart();
  };

  const handleWishlistToggle = (p: ShowcaseProductItem, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist({
      productId: p.id,
      sku: p.sku || p.id,
      name: p.name,
      price: p.price,
      salePrice: p.salePrice || null,
      image: p.primaryImage,
    });
    toast.success(
      isInWishlist(p.id) ? "Removed from wishlist" : "Added to your favourites"
    );
  };

  return (
    <section className="featured-favourites-section" id="featured-favourites">
      <div className="favourites-container">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45 }}
          className="favourites-top"
        >
          <div>
            <span className="ref-eyebrow ref-eyebrow-plum">OUR CURATED PICKS</span>
            <h2
              style={{
                fontFamily: "var(--serif)",
                fontSize: "clamp(28px, 3.6vw, 40px)",
                color: "var(--plum)",
                margin: 0,
              }}
            >
              Meet your new little favourites.
            </h2>
          </div>

          {/* Animated Sliding Pill Filter Tabs */}
          <div className="favourites-tabs" role="tablist" aria-label="Featured category filter">
            {TABS.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={`relative px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer border ${
                    isSelected
                      ? "text-white border-[#8b3e55]"
                      : "text-[#6b635b] bg-white border-[#ebdcd0] hover:border-[#8b3e55] hover:text-[#8b3e55]"
                  }`}
                  onClick={() => setActiveTab(tab.id)}
                  role="tab"
                  aria-selected={isSelected}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="favActiveTabPill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#8b3e55] -z-0"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Animated 4-card Grid */}
        {displayProducts.length === 0 ? (
          <div className="bg-white border border-[#ebdcd0] rounded-2xl p-10 text-center mb-8">
            <p className="text-sm text-[#6b635b] mb-4">
              Fresh pieces in this collection are currently being curated.
            </p>
            <Link href="/shop" className="button-plum">
              <span>Browse full catalogue</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="favourites-grid"
            >
              {displayProducts.map((p, idx) => {
                const isSaved = isInWishlist(p.id);
                const isLowStock = p.availableQuantity > 0 && p.availableQuantity <= 3;

                return (
                  <motion.div
                    key={p.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: idx * 0.06 }}
                    whileHover={{ y: -5 }}
                    className="ref-catalogue-card"
                  >
                    <div className="ref-card-photo">
                      <Link href={`/product/${p.id}`} className="block w-full h-full">
                        <img
                          src={p.primaryImage}
                          alt={p.name}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src =
                              "/assets/hero-flatlay.jpg";
                          }}
                        />
                      </Link>

                      {/* Low stock indicator */}
                      {isLowStock && (
                        <span className="absolute top-2.5 left-2.5 z-10 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                          Only {p.availableQuantity} left
                        </span>
                      )}

                      {/* Wishlist Button */}
                      <motion.button
                        whileTap={{ scale: 0.85 }}
                        type="button"
                        className={`ref-save-product ${isSaved ? "is-saved" : ""}`}
                        onClick={(e) => handleWishlistToggle(p, e)}
                        aria-label={isSaved ? "Remove from favourites" : "Save to favourites"}
                      >
                        <Heart className="w-4 h-4" />
                      </motion.button>

                      {/* Quick Add Button */}
                      <motion.button
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.94 }}
                        type="button"
                        className="ref-quick-add"
                        onClick={(e) => handleQuickAdd(p, e)}
                      >
                        + Quick Add
                      </motion.button>
                    </div>

                    <div className="ref-card-copy">
                      <span className="ref-card-category">
                        {p.category?.name || "Curated Treasure"}
                      </span>
                      <Link
                        href={`/product/${p.id}`}
                        className="ref-card-title line-clamp-2 min-h-[2.6rem]"
                        title={p.name}
                      >
                        {p.name}
                      </Link>
                      <div className="ref-card-price flex items-baseline gap-2">
                        <span>₹{p.price}</span>
                        {p.salePrice && p.salePrice > p.price && (
                          <span className="text-xs line-through text-stone-400 font-normal">
                            ₹{p.salePrice}
                          </span>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          </AnimatePresence>
        )}

        <motion.div
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.98 }}
          style={{ textAlign: "center" }}
        >
          <Link href={activeMeta.href} className="button-plum">
            <span>{activeMeta.ctaLabel}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
