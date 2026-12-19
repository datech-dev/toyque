"use client";

import Link from "next/link";
import { Heart, ShoppingBag } from "lucide-react";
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

  const isOutOfStock = product.availableQuantity <= 0;
  const isLowStock = product.availableQuantity > 0 && product.availableQuantity <= 5;
  const hasDiscount =
    typeof product.salePrice === "number" && product.salePrice > product.price;
  const wishlisted = isInWishlist(product.id);

  const displayImage =
    product.primaryImage || "/products/catalog/placeholder.webp";

  const firstVariant =
    product.variants?.find((v) => v.stock > 0) || product.variants?.[0];

  const handleWishlistClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist({
      productId: product.id,
      sku: product.sku,
      name: product.name,
      price: product.price,
      salePrice: product.salePrice ?? null,
      image: displayImage,
    });
  };

  const handleAddToCartClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    addItem({
      productId: product.id,
      sku: product.sku,
      name: product.name,
      price: product.price,
      salePrice: product.salePrice ?? null,
      image: displayImage,
      size: firstVariant?.size || undefined,
      color: product.color || undefined,
      quantity: 1,
      availableStock: firstVariant?.stock ?? product.availableQuantity,
    });
  };

  return (
    <div className="group flex flex-col h-full bg-white rounded-[14px] border border-[#e2e5f0] overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_6px_20px_rgba(30,34,81,0.07)]">
      {/* Image Container */}
      <div className="relative aspect-square w-full overflow-hidden bg-[#f8f9fc]">
        <Link href={`/product/${product.id}`} className="block w-full h-full">
          <img
            src={displayImage}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </Link>

        {/* Top-Right Wishlist Heart Button */}
        <button
          type="button"
          onClick={handleWishlistClick}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center border shadow-xs transition-colors cursor-pointer ${
            wishlisted
              ? "bg-[#e8473d] border-[#e8473d] text-white"
              : "bg-white/95 border-[#e2e5f0] text-[#4a4f78] hover:text-[#e8473d]"
          }`}
        >
          <Heart className={`w-4 h-4 ${wishlisted ? "fill-white" : ""}`} />
        </button>

        {/* Sold Out Badge */}
        {isOutOfStock && (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-[6px] bg-white/95 text-[#1e2251] text-[11px] font-extrabold uppercase tracking-wide border border-[#e2e5f0] shadow-xs">
            Sold out
          </span>
        )}
      </div>

      {/* Card Body */}
      <div className="p-4 flex flex-col flex-1 gap-2">
        <Link href={`/product/${product.id}`} className="block">
          <h3 className="text-[16px] sm:text-[17px] font-bold text-[#1e2251] leading-[1.35] line-clamp-2 hover:underline fk-font-body">
            {product.name}
          </h3>
        </Link>

        {/* Low Stock Coral Pill */}
        {isLowStock && (
          <div>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[3px] bg-[#e8473d]/[0.07] border border-[#e8473d]/10 text-[#e8473d] text-[11px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#e8473d]" />
              <span>Only {product.availableQuantity} left</span>
            </span>
          </div>
        )}

        {/* Price & Add to Cart */}
        <div className="mt-auto pt-2 space-y-2.5">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-[15px] sm:text-base font-extrabold text-[#1e2251] fk-font-heading">
              {formatCurrency(product.price)}
            </span>
            {hasDiscount && product.salePrice && (
              <span className="text-xs text-[#4a4f78]/70 line-through">
                {formatCurrency(product.salePrice)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleAddToCartClick}
            disabled={isOutOfStock}
            className="w-full py-2 px-3 rounded-[10px] bg-[#ffc93c] hover:bg-[#f5b400] disabled:bg-slate-200 disabled:text-slate-400 text-[#1e2251] text-xs font-extrabold tracking-wide transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{isOutOfStock ? "Out of Stock" : "Add to Cart"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
