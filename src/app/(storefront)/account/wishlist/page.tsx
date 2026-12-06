"use client";

import Link from "next/link";
import Image from "next/image";
import { Heart, ShoppingBag, Trash2, ArrowRight } from "lucide-react";
import { useWishlist } from "@/context/wishlist-context";
import { useCart } from "@/context/cart-context";
import { formatCurrency, getEffectiveUnitPrice } from "@/lib/utils";

export default function WishlistPage() {
  const { items, removeItem, totalItems } = useWishlist();
  const { addItem } = useCart();

  const handleMoveToCart = (item: any) => {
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
  };

  if (items.length === 0) {
    return (
      <div className="bg-[#FDFBF7] min-h-[65vh] flex flex-col items-center justify-center p-8 text-center">
        <div className="w-16 h-16 rounded-full bg-[#F8F4EE] text-[#9A6B00] flex items-center justify-center mb-4">
          <Heart className="w-8 h-8 opacity-60" />
        </div>
        <h1 className="font-heading text-3xl font-normal text-[#1F2421]">
          Your Wishlist is Empty
        </h1>
        <p className="text-xs sm:text-sm text-[#6B7280] mt-2 max-w-md font-light">
          Save your favourite wooden toys, sensory puzzles, and playful gifts to revisit whenever you wish.
        </p>
        <Link
          href="/shop"
          className="mt-6 inline-flex items-center gap-2 bg-[#1F2421] text-white px-7 py-3 text-xs font-semibold tracking-widest uppercase rounded shadow hover:bg-[#1F2421]/90 transition-colors"
        >
          <span>Explore Collections</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-[#FDFBF7] min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center max-w-xl mx-auto">
          <span className="text-xs uppercase tracking-[0.3em] text-[#6B7280] font-medium font-sans block mb-1">
            Saved Curations
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-normal text-[#1F2421]">
            My Wishlist ({totalItems})
          </h1>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
          {items.map((item) => (
            <div
              key={item.productId}
              className="bg-white rounded-lg border border-[#EAE4DC] overflow-hidden shadow-sm flex flex-col justify-between"
            >
              <div className="relative aspect-[3/4] bg-[#F8F4EE]">
                <Link href={`/product/${item.productId}`}>
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    sizes="(max-width: 640px) 50vw, 25vw"
                    className="object-cover"
                  />
                </Link>
                <button
                  onClick={() => removeItem(item.productId)}
                  className="absolute top-2.5 right-2.5 p-2 rounded-full bg-white/80 text-[#6B7280] hover:text-[#9A6B00] transition-colors"
                  aria-label="Remove from wishlist"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 space-y-3">
                <Link
                  href={`/product/${item.productId}`}
                  className="font-heading text-sm font-semibold text-[#1F2421] hover:text-[#9A6B00] transition-colors line-clamp-1 block"
                >
                  {item.name}
                </Link>
                <div className="text-xs font-bold text-[#9A6B00]">
                  {formatCurrency(getEffectiveUnitPrice(item.price, item.salePrice))}
                </div>

                <button
                  onClick={() => handleMoveToCart(item)}
                  className="w-full py-2.5 px-3 bg-[#1F2421] text-white text-[11px] font-semibold tracking-wider uppercase rounded hover:bg-[#1F2421]/90 transition-colors flex items-center justify-center gap-1.5"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Move to Bag</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

