"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Heart, ShoppingBag, Eye, Check } from "lucide-react";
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
    fabric?: string | null;
    color?: string | null;
    sizeOptions?: string[];
    primaryImage?: string | null;
    secondaryImage?: string | null;
    collection?: string | null;
    isCustomizable?: boolean;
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
      : product.primaryImage || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&q=80";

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
      size: product.sizeOptions?.[0] || "Standard",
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
    <div
      className="group flex flex-col h-full bg-[#F5F0E8] text-[#352A24] transition-all"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Product Image Container */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#E9DFD1] rounded-sm">
        <Link href={`/product/${product.id}`} className="block w-full h-full">
          <Image
            src={displayImage}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover object-center transition-all duration-700 ease-out group-hover:scale-105"
          />
        </Link>

        {/* Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5 z-10">
          {product.isCustomizable && (
            <span className="bg-[#352A24]/90 text-white text-[9px] uppercase tracking-widest px-2 py-0.5 rounded font-sans">
              Bespoke
            </span>
          )}
          {isOutOfStock ? (
            <span className="bg-[#806C59] text-white text-[9px] uppercase tracking-widest px-2 py-0.5 rounded font-sans">
              Sold Out
            </span>
          ) : isLowStock ? (
            <span className="bg-[#713D45] text-white text-[9px] uppercase tracking-widest px-2 py-0.5 rounded font-sans">
              Only {product.availableQuantity} left
            </span>
          ) : null}
        </div>

        {/* Wishlist Button */}
        <button
          onClick={handleWishlistClick}
          className={`absolute top-2.5 right-2.5 p-2 rounded-full backdrop-blur-md transition-all duration-300 z-10 ${
            isFavorited
              ? "bg-[#713D45] text-white"
              : "bg-white/80 text-[#352A24] hover:bg-white hover:text-[#713D45]"
          }`}
          aria-label={isFavorited ? "Remove from wishlist" : "Add to wishlist"}
        >
          <Heart className={`w-3.5 h-3.5 ${isFavorited ? "fill-current" : ""}`} />
        </button>

        {/* Quick Add Overlay on Hover */}
        {!isOutOfStock && (
          <div className="absolute inset-x-2 bottom-2 z-10 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
            <button
              onClick={handleQuickAdd}
              disabled={isAdding}
              className="w-full py-2.5 px-3 bg-[#352A24]/95 text-white text-[11px] font-semibold tracking-widest uppercase rounded shadow-lg backdrop-blur-sm hover:bg-[#713D45] transition-colors flex items-center justify-center gap-1.5"
            >
              {isAdding ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Added to Bag</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Quick Add</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Product Information */}
      <div className="pt-3 pb-1 flex flex-col flex-1 justify-between">
        <div>
          {product.fabric && (
            <span className="text-[10px] uppercase tracking-wider text-[#806C59] block mb-1">
              {product.fabric}
            </span>
          )}
          <Link
            href={`/product/${product.id}`}
            className="font-heading text-sm sm:text-base font-normal text-[#352A24] hover:text-[#713D45] transition-colors line-clamp-1 leading-snug"
          >
            {product.name}
          </Link>
        </div>

        <div className="mt-1.5 flex items-baseline gap-2">
          {product.salePrice ? (
            <>
              <span className="text-xs sm:text-sm font-semibold text-[#713D45]">
                {formatCurrency(product.salePrice)}
              </span>
              <span className="text-xs text-[#806C59] line-through">
                {formatCurrency(product.price)}
              </span>
            </>
          ) : (
            <span className="text-xs sm:text-sm font-semibold text-[#352A24]">
              {formatCurrency(product.price)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

