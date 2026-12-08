"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Heart, ShoppingBag, Check } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useCart } from "@/context/cart-context";
import { useWishlist } from "@/context/wishlist-context";

export interface ProductCardProps {
  product: {
    id: string;
    sku: string;
    name: string;
    price: number;
    salePrice?: number | null;
    availableQuantity: number;
    color?: string | null;
    category?: { name: string; slug: string } | null;
    targetAgeGroup?: string | null;
    primaryImage?: string | null;
    secondaryImage?: string | null;
    variants?: Array<{
      id: string;
      name: string;
      stock: number;
      size?: string | null;
    }>;
  };
}

export function ProductCard({ product }: ProductCardProps) {
  const { addItem } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const [isHovered, setIsHovered] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  const isFavorited = isInWishlist(product.id);
  const isOutOfStock = product.availableQuantity <= 0;
  const isLowStock = product.availableQuantity > 0 && product.availableQuantity <= 3;

  const displayImage =
    isHovered && product.secondaryImage
      ? product.secondaryImage
      : product.primaryImage || "/products/catalog/placeholder.webp";

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;

    setIsAdding(true);
    addItem({
      productId: product.id,
      sku: product.sku,
      name: product.name,
      price: product.price,
      salePrice: product.salePrice,
      image: product.primaryImage || displayImage,
      size: "Standard",
      color: product.color || undefined,
      quantity: 1,
      availableStock: product.availableQuantity,
    });

    setTimeout(() => setIsAdding(false), 800);
  };

  const handleWishlistClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist({
      productId: product.id,
      name: product.name,
      sku: product.sku,
      price: product.price,
      salePrice: product.salePrice,
      image: product.primaryImage || displayImage,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -4 }}
      className="group flex flex-col h-full bg-white rounded-2xl border border-[#EAE4DC] hover:border-[#C6A66B] p-2.5 sm:p-3 transition-shadow duration-300 hover:shadow-lg relative overflow-hidden"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Product Image Container */}
      <div className="relative aspect-square w-full overflow-hidden bg-[#FAF8F4] rounded-xl">
        <Link href={`/product/${product.id}`} className="block w-full h-full">
          <Image
            src={displayImage}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-contain p-2 sm:p-3 transition-all duration-500 ease-out group-hover:scale-105"
          />
        </Link>

        {/* Stock Badges only (no noisy age-group badge spamming photos) */}
        <div className="absolute top-2 left-2 flex flex-col gap-1 z-10">
          {isOutOfStock ? (
            <span className="bg-stone-800 text-white text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
              Sold Out
            </span>
          ) : isLowStock ? (
            <span className="bg-[#B38B45] text-white text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
              Only {product.availableQuantity} left
            </span>
          ) : null}
        </div>

        {/* Wishlist Button */}
        <motion.button
          whileTap={{ scale: 0.85 }}
          onClick={handleWishlistClick}
          className={`absolute top-2 right-2 p-1.5 rounded-full backdrop-blur-md transition-all duration-300 z-10 ${
            isFavorited
              ? "bg-[#202321] text-white shadow-xs"
              : "bg-white/90 text-[#202321] border border-[#EAE4DC] hover:text-[#B38B45] hover:border-[#C6A66B]"
          }`}
          aria-label={isFavorited ? "Remove from wishlist" : "Add to wishlist"}
        >
          <Heart className={`w-3.5 h-3.5 ${isFavorited ? "fill-current" : ""}`} />
        </motion.button>

        {/* Quick Add Overlay (desktop hover only — mobile renders a dedicated button below to keep image unobstructed) */}
        {!isOutOfStock && (
          <div className="hidden sm:block absolute inset-x-2 bottom-2 z-10 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={handleQuickAdd}
              disabled={isAdding}
              className="w-full py-2 px-3 bg-[#202321] text-white text-[11px] font-bold tracking-wider uppercase rounded-xl shadow-md hover:bg-black transition-colors flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B38B45]"
            >
              {isAdding ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-3.5 h-3.5 text-[#C6A66B]" />
                  <span>Quick Add</span>
                </>
              )}
            </motion.button>
          </div>
        )}
      </div>

      {/* Product Information */}
      <div className="pt-2.5 pb-0.5 flex flex-col flex-1 justify-between">
        <div>
          {product.category?.name && (
            <span className="block text-[10px] uppercase font-semibold tracking-wider text-[#9d5d6e] mb-0.5 truncate">
              {product.category.name}
            </span>
          )}
          <Link
            href={`/product/${product.id}`}
            className="font-heading text-xs sm:text-[13px] font-medium text-[#202321] hover:text-[#460329] transition-colors line-clamp-2 min-h-[2.3rem] leading-snug block"
            title={product.name}
          >
            {product.name}
          </Link>
        </div>

        <div className="mt-2.5 pt-2 border-t border-[#F5EFE6]">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-xs sm:text-sm font-bold text-[#202321]">
                {formatCurrency(product.price)}
              </span>
              {product.salePrice && product.salePrice > product.price && (
                <>
                  <span className="text-[10px] text-slate-400 line-through">
                    {formatCurrency(product.salePrice)}
                  </span>
                  <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1 py-0.2 rounded border border-emerald-200">
                    {Math.round(((product.salePrice - product.price) / product.salePrice) * 100)}% OFF
                  </span>
                </>
              )}
            </div>

            <div className="text-[10px] font-medium shrink-0">
              {isOutOfStock ? (
                <span className="text-rose-600 font-semibold">Sold Out</span>
              ) : (
                <span className="text-emerald-700 font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  In Stock
                </span>
              )}
            </div>
          </div>

          {/* Mobile Quick Add Button (cleanly placed below info, never covering product image) */}
          {!isOutOfStock && (
            <button
              type="button"
              onClick={handleQuickAdd}
              disabled={isAdding}
              className="sm:hidden mt-2.5 w-full py-2 px-2.5 bg-[#202321] text-white text-[11px] font-bold tracking-wider uppercase rounded-xl active:scale-[0.98] transition-all flex items-center justify-center gap-1.5"
            >
              {isAdding ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-3.5 h-3.5 text-[#C6A66B]" />
                  <span>Quick Add</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
