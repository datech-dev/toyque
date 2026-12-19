"use client";

import { useCart } from "@/context/cart-context";
import { FLAT_SHIPPING_FEE, FREE_SHIPPING_THRESHOLD } from "@/lib/constants";
import { formatCurrency, getEffectiveUnitPrice } from "@/lib/utils";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight, Sparkles } from "lucide-react";
import Image from "next/image";

export function CartDrawer() {
  const { items, removeItem, updateQuantity, isCartOpen, closeCart, subtotal, totalItems } = useCart();

  const isFreeShipping = subtotal >= FREE_SHIPPING_THRESHOLD;
  const shippingFee = isFreeShipping || subtotal === 0 ? 0 : FLAT_SHIPPING_FEE;
  const total = subtotal + shippingFee;

  return (
    <AnimatePresence>
      {isCartOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden" role="dialog" aria-modal="true">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 bg-[#202321]/60 backdrop-blur-xs"
            onClick={closeCart}
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10 pointer-events-none">
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              aria-label="Shopping Bag"
              className="pointer-events-auto w-screen max-w-md bg-[#FAF8F4] text-[#202321] shadow-2xl flex flex-col border-l border-[#EAE4DC]"
            >
          {/* Header */}
          <div className="px-6 py-5 border-b border-[#EAE4DC] flex items-center justify-between bg-white">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#B38B45]" />
              <h2 className="font-heading text-lg font-bold tracking-tight">
                Shopping Bag ({totalItems})
              </h2>
            </div>
            <button
              onClick={closeCart}
              className="p-1.5 rounded-full hover:bg-stone-100 text-[#202321] transition-colors"
              aria-label="Close cart"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
                <div className="w-16 h-16 rounded-full bg-white border border-[#EAE4DC] flex items-center justify-center text-[#B38B45] shadow-xs">
                  <ShoppingBag className="w-8 h-8 opacity-70" />
                </div>
                <div>
                  <p className="font-heading text-lg font-bold text-[#202321]">
                    Your shopping bag is empty
                  </p>
                  <p className="text-xs text-slate-500 mt-1 max-w-xs leading-relaxed">
                    Explore our non-toxic wooden toys, gentle hair accessories, and waterproof 18K anti-tarnish jewellery.
                  </p>
                </div>
                <Link
                  href="/shop"
                  onClick={closeCart}
                  className="inline-flex items-center gap-2 bg-[#202321] text-white px-6 py-3 rounded-xl text-xs font-bold tracking-wider uppercase hover:bg-black transition-colors shadow-xs"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#C6A66B]" />
                  <span>Explore Collections</span>
                </Link>
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className="flex gap-4 p-3.5 bg-white rounded-2xl border border-[#EAE4DC] transition-all hover:border-[#C6A66B] shadow-2xs"
                >
                  {/* Thumbnail */}
                  <div className="relative w-20 h-24 rounded-xl overflow-hidden bg-[#FAF8F4] shrink-0 border border-[#EAE4DC]">
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      className="object-contain p-2"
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
                          className="font-heading text-xs sm:text-sm font-bold text-[#202321] hover:text-[#B38B45] transition-colors line-clamp-1"
                        >
                          {item.name}
                        </Link>
                        <button
                          onClick={() => removeItem(item.id)}
                          className="text-slate-400 hover:text-rose-600 p-1 transition-colors"
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="text-[11px] text-slate-500 mt-0.5 space-x-2 font-medium">
                        {item.size && <span>Size: {item.size}</span>}
                        {item.color && <span>• Color: {item.color}</span>}
                      </div>

                      <div className="text-xs font-bold text-[#202321] mt-1">
                        {formatCurrency(getEffectiveUnitPrice(item.price, item.salePrice))}
                      </div>
                    </div>

                    {/* Quantity controls */}
                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-[#F5EFE6]">
                      <div className="flex items-center border border-[#EAE4DC] rounded-lg bg-[#FAF8F4]">
                        <button
                          onClick={() => updateQuantity(item.id, -1)}
                          className="p-1 text-slate-600 hover:text-[#202321] transition-colors"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 text-xs font-bold text-[#202321]">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.id, 1)}
                          className="p-1 text-slate-600 hover:text-[#202321] transition-colors"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="text-xs font-bold text-[#202321]">
                        {formatCurrency(getEffectiveUnitPrice(item.price, item.salePrice) * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer & Checkout */}
          {items.length > 0 && (
            <div className="p-6 border-t border-[#EAE4DC] bg-white space-y-4">
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-500">
                  <span>Bag Subtotal</span>
                  <span className="font-semibold text-[#202321]">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Shipping</span>
                  {shippingFee === 0 ? (
                    <span className="text-emerald-700 font-bold">FREE</span>
                  ) : (
                    <span className="font-semibold text-[#202321]">{formatCurrency(shippingFee)}</span>
                  )}
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Applicable Taxes (GST)</span>
                  <span className="font-medium text-slate-600">As per product</span>
                </div>
                <div className="flex justify-between text-sm font-heading font-bold text-[#202321] pt-2 border-t border-[#EAE4DC]">
                  <span>Payable Total</span>
                  <span className="text-[#B38B45] text-base">{formatCurrency(total)}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <Link
                  href="/cart"
                  onClick={closeCart}
                  className="py-3 px-4 border border-[#EAE4DC] bg-[#FAF8F4] text-[#202321] text-xs font-bold tracking-wider uppercase text-center rounded-xl hover:border-[#B38B45] transition-colors"
                >
                  View Bag
                </Link>
                <Link
                  href="/checkout"
                  onClick={closeCart}
                  className="py-3 px-4 bg-[#202321] text-white text-xs font-bold tracking-wider uppercase text-center rounded-xl hover:bg-black transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <span>Checkout</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#C6A66B]" />
                </Link>
              </div>
            </div>
          )}
            </motion.aside>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
