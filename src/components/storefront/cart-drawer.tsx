"use client";

import { useCart } from "@/context/cart-context";
import { formatCurrency } from "@/lib/utils";
import Link from "next/link";
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight } from "lucide-react";
import Image from "next/image";

export function CartDrawer() {
  const { items, removeItem, updateQuantity, isCartOpen, closeCart, subtotal, totalItems } = useCart();

  if (!isCartOpen) return null;

  const estimatedTax = (subtotal * 0.05);
  const total = subtotal + estimatedTax;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden" role="dialog" aria-modal="true">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#352A24]/60 backdrop-blur-sm transition-opacity"
        onClick={closeCart}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <aside
          aria-label="Shopping Bag"
          className="w-screen max-w-md bg-[#F5F0E8] text-[#352A24] shadow-2xl flex flex-col border-l border-[#927B6B]/20"
        >
          {/* Header */}
          <div className="px-6 py-5 border-b border-[#927B6B]/20 flex items-center justify-between bg-[#E9DFD1]/50">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#713D45]" />
              <h2 className="font-heading text-lg font-semibold tracking-wide">
                Shopping Bag ({totalItems})
              </h2>
            </div>
            <button
              onClick={closeCart}
              className="p-1.5 rounded-full hover:bg-[#927B6B]/20 text-[#352A24] transition-colors"
              aria-label="Close cart"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
                <div className="w-16 h-16 rounded-full bg-[#E9DFD1] flex items-center justify-center text-[#806C59]">
                  <ShoppingBag className="w-8 h-8 opacity-60" />
                </div>
                <div>
                  <p className="font-heading text-lg font-medium text-[#352A24]">
                    Your shopping bag is empty
                  </p>
                  <p className="text-sm text-[#806C59] mt-1 max-w-xs">
                    Explore our handcrafted designer blouses, sarees, and couture pieces.
                  </p>
                </div>
                <Link
                  href="/shop"
                  onClick={closeCart}
                  className="inline-flex items-center gap-2 bg-[#713D45] text-white px-6 py-2.5 text-xs font-semibold tracking-wider uppercase hover:bg-[#713D45]/90 transition-colors"
                >
                  Explore Collection
                </Link>
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className="flex gap-4 p-3 bg-white/70 rounded-lg border border-[#927B6B]/20 transition-all hover:bg-white"
                >
                  {/* Thumbnail */}
                  <div className="relative w-20 h-24 rounded overflow-hidden bg-[#E9DFD1] flex-shrink-0">
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      className="object-cover"
                      sizes="80px"
                    />
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/product/${item.productId}`}
                          onClick={closeCart}
                          className="font-heading text-sm font-semibold hover:text-[#713D45] transition-colors line-clamp-1"
                        >
                          {item.name}
                        </Link>
                        <button
                          onClick={() => removeItem(item.id)}
                          className="text-[#806C59] hover:text-[#713D45] p-1 transition-colors"
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="text-xs text-[#806C59] mt-0.5 space-x-2">
                        {item.size && <span>Size: {item.size}</span>}
                        {item.color && <span>• Color: {item.color}</span>}
                      </div>

                      <div className="text-xs font-medium text-[#713D45] mt-1">
                        {formatCurrency(item.salePrice || item.price)}
                      </div>
                    </div>

                    {/* Quantity controls */}
                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-[#927B6B]/10">
                      <div className="flex items-center border border-[#927B6B]/30 rounded bg-white">
                        <button
                          onClick={() => updateQuantity(item.id, -1)}
                          className="p-1 text-[#806C59] hover:text-[#352A24] transition-colors"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 text-xs font-semibold text-[#352A24]">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.id, 1)}
                          className="p-1 text-[#806C59] hover:text-[#352A24] transition-colors"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="text-xs font-semibold text-[#352A24]">
                        {formatCurrency((item.salePrice || item.price) * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer & Checkout */}
          {items.length > 0 && (
            <div className="p-6 border-t border-[#927B6B]/20 bg-[#E9DFD1]/50 space-y-4">
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-[#806C59]">
                  <span>Bag Subtotal</span>
                  <span className="font-medium text-[#352A24]">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#806C59]">
                  <span>Estimated GST (5%)</span>
                  <span className="font-medium text-[#352A24]">{formatCurrency(estimatedTax)}</span>
                </div>
                <div className="flex justify-between text-[#806C59]">
                  <span>Shipping</span>
                  <span className="text-emerald-700 font-medium">Complimentary</span>
                </div>
                <div className="flex justify-between text-sm font-heading font-bold text-[#352A24] pt-2 border-t border-[#927B6B]/20">
                  <span>Payable Total</span>
                  <span className="text-[#713D45]">{formatCurrency(total)}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <Link
                  href="/cart"
                  onClick={closeCart}
                  className="py-3 px-4 border border-[#352A24] text-[#352A24] text-xs font-semibold tracking-wider uppercase text-center hover:bg-[#352A24] hover:text-white transition-colors"
                >
                  View Bag
                </Link>
                <Link
                  href="/checkout"
                  onClick={closeCart}
                  className="py-3 px-4 bg-[#713D45] text-white text-xs font-semibold tracking-wider uppercase text-center hover:bg-[#713D45]/90 transition-colors flex items-center justify-center gap-1.5"
                >
                  Checkout <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

