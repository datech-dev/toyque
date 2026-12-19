"use client";

import Link from "next/link";
import { Heart, ShoppingBag, Trash2, ArrowRight } from "lucide-react";
import { useWishlist, type WishlistItem } from "@/context/wishlist-context";
import { useCart } from "@/context/cart-context";
import { formatCurrency, getEffectiveUnitPrice } from "@/lib/utils";

export default function WishlistPage() {
  const { items, removeItem, totalItems } = useWishlist();
  const { addItem, openCart } = useCart();

  const handleMoveToCart = (item: WishlistItem) => {
    addItem({
      productId: item.productId,
      sku: item.sku,
      name: item.name,
      price: item.price,
      salePrice: item.salePrice,
      image: item.image,
      quantity: 1,
      availableStock: 10,
    });
    removeItem(item.productId);
    openCart();
  };

  if (items.length === 0) {
    return (
      <div className="bg-[#f8f9fc] min-h-[65vh] flex flex-col items-center justify-center p-8 text-center">
        <div className="w-16 h-16 rounded-full bg-[#edf3ff] text-[#1e2251] flex items-center justify-center mb-4">
          <Heart className="w-8 h-8 opacity-75" />
        </div>
        <h1 className="fk-font-heading text-3xl font-bold text-[#1e2251]">
          Your Wishlist is Empty
        </h1>
        <p className="text-xs sm:text-sm text-[#4a4f78] mt-2 max-w-md">
          Save your favourite wooden toys, sensory puzzles, and playful gifts to revisit whenever you wish.
        </p>
        <Link
          href="/shop"
          className="mt-6 inline-flex items-center gap-2 bg-[#ffc93c] text-[#1e2251] px-7 py-3 text-xs font-extrabold tracking-wider uppercase rounded-[10px] shadow-xs hover:bg-[#f5b400] transition-colors"
        >
          <span>Explore Collections</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-[#f8f9fc] min-h-screen py-10 sm:py-12">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <span className="text-xs uppercase tracking-[0.2em] text-[#4a4f78] font-bold block mb-1">
              Saved Favourites
            </span>
            <h1 className="fk-font-heading text-2xl sm:text-3xl font-bold text-[#1e2251]">
              My Wishlist ({totalItems})
            </h1>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1e2251] hover:underline"
          >
            <span>Continue Shopping</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {items.map((item) => {
            const effectivePrice = getEffectiveUnitPrice(item.price, item.salePrice);
            const hasDiscount =
              typeof item.salePrice === "number" &&
              item.salePrice > 0 &&
              item.salePrice < item.price;

            return (
              <div
                key={item.productId}
                className="group flex flex-col h-full bg-white rounded-[14px] border border-[#e2e5f0] overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_6px_20px_rgba(30,34,81,0.07)]"
              >
                {/* Uncropped Square Image Container */}
                <div className="relative aspect-square w-full overflow-hidden bg-[#f8f9fc]">
                  <Link href={`/product/${item.productId}`} className="block w-full h-full p-3">
                    <img
                      src={item.image || "/products/catalog/placeholder.webp"}
                      alt={item.name}
                      loading="lazy"
                      className="w-full h-full object-contain transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                    />
                  </Link>
                  <button
                    type="button"
                    onClick={() => removeItem(item.productId)}
                    className="absolute top-2.5 right-2.5 p-2 rounded-full bg-white/95 border border-[#e2e5f0] text-[#4a4f78] hover:text-[#e8473d] transition-colors shadow-2xs cursor-pointer"
                    aria-label="Remove from wishlist"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Card Body */}
                <div className="p-4 flex flex-col flex-1 gap-2">
                  <Link
                    href={`/product/${item.productId}`}
                    className="text-[15px] sm:text-[16px] font-bold text-[#1e2251] leading-[1.35] line-clamp-2 hover:underline fk-font-body"
                  >
                    {item.name}
                  </Link>

                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="text-[15px] sm:text-base font-extrabold text-[#1e2251] fk-font-heading">
                      {formatCurrency(effectivePrice)}
                    </span>
                    {hasDiscount && (
                      <span className="text-xs text-[#4a4f78]/70 line-through">
                        {formatCurrency(item.price)}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleMoveToCart(item)}
                    className="mt-auto w-full py-2.5 px-3 bg-[#ffc93c] hover:bg-[#f5b400] text-[#1e2251] text-xs font-extrabold tracking-wide rounded-[10px] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Move to Bag</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
