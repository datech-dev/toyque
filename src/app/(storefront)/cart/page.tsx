"use client";

import Link from "next/link";
import Image from "next/image";
import {
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  ArrowRight,
  ShieldCheck,
  Truck,
  RotateCcw,
  Lock,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { useCart } from "@/context/cart-context";
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";

export default function CartPage() {
  const { items, removeItem, updateQuantity, subtotal, totalItems } = useCart();

  // Free shipping threshold rule (₹499)
  const freeShippingThreshold = 499;
  const isFreeShipping = subtotal >= freeShippingThreshold;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const progressPercent = Math.min(100, (subtotal / freeShippingThreshold) * 100);

  const shippingFee = isFreeShipping || subtotal === 0 ? 0 : 50;
  const estimatedTax = subtotal * 0.05; // 5% GST included
  const totalPayable = subtotal + shippingFee;

  if (items.length === 0) {
    return (
      <div className="bg-[#FAF8F4] min-h-[75vh] flex flex-col items-center justify-center py-20 px-4 text-center border-b border-[#EAE4DC]">
        <div className="w-20 h-20 rounded-full bg-white border border-[#EAE4DC] flex items-center justify-center text-[#B38B45] mb-5 shadow-xs">
          <ShoppingBag className="w-9 h-9 opacity-75" />
        </div>
        <h1 className="font-heading text-3xl sm:text-4xl font-normal text-[#202321]">
          Your Shopping Bag is Empty
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-2.5 max-w-md font-normal leading-relaxed">
          Looks like you haven&apos;t added any creations yet. Explore our handcrafted hair accessories, waterproof jewellery, and child-safe toys.
        </p>

        {/* Quick Discovery Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
          <Link
            href="/shop?category=hair-clips"
            className="px-4 py-2 rounded-full bg-white border border-[#EAE4DC] text-xs font-semibold text-[#202321] hover:border-[#B38B45] hover:text-[#B38B45] transition-colors shadow-2xs"
          >
            Hair Clips
          </Link>
          <Link
            href="/shop?category=scrunchies"
            className="px-4 py-2 rounded-full bg-white border border-[#EAE4DC] text-xs font-semibold text-[#202321] hover:border-[#B38B45] hover:text-[#B38B45] transition-colors shadow-2xs"
          >
            Scrunchies
          </Link>
          <Link
            href="/shop?category=kids-toys"
            className="px-4 py-2 rounded-full bg-white border border-[#EAE4DC] text-xs font-semibold text-[#202321] hover:border-[#B38B45] hover:text-[#B38B45] transition-colors shadow-2xs"
          >
            Kids&apos; Toys
          </Link>
          <Link
            href="/shop?category=earrings"
            className="px-4 py-2 rounded-full bg-white border border-[#EAE4DC] text-xs font-semibold text-[#202321] hover:border-[#B38B45] hover:text-[#B38B45] transition-colors shadow-2xs"
          >
            18K Jewellery
          </Link>
        </div>

        <Link
          href="/shop"
          className="mt-8 inline-flex items-center gap-2 bg-[#202321] text-white px-8 py-3.5 text-xs font-bold tracking-widest uppercase hover:bg-black transition-colors shadow-md rounded-xl"
        >
          <span>Explore All Collections</span>
          <ArrowRight className="w-4 h-4 text-[#C6A66B]" />
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-[#FAF8F4] min-h-screen py-8 sm:py-12 border-b border-[#EAE4DC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header with Item Count */}
        <div className="mb-6">
          <span className="text-xs uppercase tracking-[0.25em] text-[#B38B45] font-bold block mb-1">
            Review Selection
          </span>
          <h1 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-normal text-[#202321]">
            Shopping Bag ({totalItems} {totalItems === 1 ? "creation" : "creations"})
          </h1>
        </div>

        {/* Free Shipping Progress Banner */}
        <div className="mb-8 p-4 bg-white rounded-2xl border border-[#EAE4DC] shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#202321] flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-[#B38B45]" />
              {isFreeShipping ? (
                <span className="text-emerald-700">Congratulations! You have unlocked Free Pan-India Delivery!</span>
              ) : (
                <span>Add <strong>{formatCurrency(remainingForFreeShipping)}</strong> more to get Free Delivery</span>
              )}
            </span>
            <span className="text-[11px] font-mono text-slate-500">
              {Math.round(progressPercent)}%
            </span>
          </div>
          <div className="w-full bg-[#FAF8F5] rounded-full h-2 overflow-hidden border border-[#EAE4DC]">
            <div
              className={`h-full transition-all duration-500 rounded-full ${
                isFreeShipping ? "bg-emerald-600" : "bg-[#B38B45]"
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Cart Content: Items Left (8 cols), Summary Right (4 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Items List (8 cols) */}
          <div className="lg:col-span-8 space-y-3">
            <div className="bg-white rounded-2xl border border-[#EAE4DC] overflow-hidden shadow-2xs divide-y divide-[#EAE4DC]">
              {items.map((item) => {
                const isOutOfStockItem =
                  item.availableStock !== undefined && item.availableStock <= 0;
                const isOverStockItem =
                  item.availableStock !== undefined &&
                  item.availableStock > 0 &&
                  item.quantity > item.availableStock;

                return (
                  <div
                    key={item.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between transition-colors hover:bg-[#FAF8F5]/50"
                  >
                    {/* Thumbnail and Title */}
                    <div className="flex gap-4 items-center flex-1 min-w-0">
                      <div className="relative w-20 h-20 sm:w-22 sm:h-22 rounded-xl overflow-hidden bg-[#FAF8F5] border border-[#EAE4DC] shrink-0 p-1">
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          className="object-contain p-1"
                          sizes="88px"
                        />
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <Link
                          href={`/product/${item.productId}`}
                          className="font-heading text-sm sm:text-base font-medium text-[#202321] hover:text-[#B38B45] transition-colors line-clamp-1 block"
                        >
                          {item.name}
                        </Link>

                        {/* Variant Badges */}
                        <div className="flex items-center gap-2 flex-wrap text-xs text-slate-500">
                          {item.color && (
                            <span className="px-2 py-0.5 rounded-full bg-[#FAF8F5] border border-[#EAE4DC] text-[11px] font-medium text-slate-700">
                              Color: {item.color}
                            </span>
                          )}
                          {item.size && item.size !== "Standard" && (
                            <span className="px-2 py-0.5 rounded-full bg-[#FAF8F5] border border-[#EAE4DC] text-[11px] font-medium text-slate-700">
                              Style: {item.size}
                            </span>
                          )}
                        </div>

                        {/* Unit Price */}
                        <div className="text-xs font-semibold text-[#202321] pt-0.5">
                          {formatCurrency(item.salePrice || item.price)}
                          <span className="text-[11px] text-slate-400 font-normal"> / piece</span>
                        </div>

                        {/* Stock Warnings */}
                        {isOutOfStockItem ? (
                          <div className="flex items-center gap-1 text-[11px] font-semibold text-rose-600">
                            <AlertCircle className="w-3.5 h-3.5" />
                            <span>This creation is now sold out. Please remove to proceed.</span>
                          </div>
                        ) : isOverStockItem ? (
                          <div className="flex items-center gap-1 text-[11px] font-semibold text-amber-600">
                            <AlertCircle className="w-3.5 h-3.5" />
                            <span>Only {item.availableStock} available in stock.</span>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {/* Stepper, Line Total & Remove Action */}
                    <div className="flex items-center justify-between w-full sm:w-auto sm:gap-6 pt-3 sm:pt-0 border-t sm:border-t-0 border-[#EAE4DC]">
                      {/* Quantity Stepper */}
                      <div className="flex items-center border border-[#EAE4DC] rounded-xl bg-white shadow-2xs">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, -1)}
                          className="p-1.5 text-slate-500 hover:text-[#202321] transition-colors"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 text-xs font-bold text-[#202321] font-mono">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, 1)}
                          disabled={item.availableStock !== undefined && item.quantity >= item.availableStock}
                          className="p-1.5 text-slate-500 hover:text-[#202321] disabled:opacity-30 transition-colors"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Line Item Total */}
                      <div className="text-sm font-bold text-[#202321] text-right min-w-[85px] font-mono">
                        {formatCurrency((item.salePrice || item.price) * item.quantity)}
                      </div>

                      {/* Remove Button */}
                      <button
                        type="button"
                        onClick={() => {
                          removeItem(item.id);
                          toast.info(`Removed ${item.name} from shopping bag.`);
                        }}
                        className="p-2 text-slate-400 hover:text-rose-600 transition-colors rounded-lg hover:bg-white"
                        aria-label="Remove item"
                        title="Remove creation from bag"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Back to Catalog Link */}
            <div className="pt-3 flex justify-between items-center text-xs">
              <Link
                href="/shop"
                className="font-bold uppercase tracking-wider text-[#202321] hover:text-[#B38B45] transition-colors flex items-center gap-1.5"
              >
                <span>← Continue Shopping</span>
              </Link>
            </div>
          </div>

          {/* Sticky Order Summary Sidebar (4 cols) */}
          <div className="lg:col-span-4">
            <div className="bg-white rounded-2xl border border-[#EAE4DC] p-6 shadow-2xs space-y-4 sticky top-24">
              <h2 className="font-heading text-lg font-bold text-[#202321] border-b border-[#EAE4DC] pb-3">
                Order Summary
              </h2>

              <div className="space-y-2.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Bag Subtotal ({totalItems} {totalItems === 1 ? "item" : "items"})</span>
                  <span className="font-bold text-[#202321] font-mono">{formatCurrency(subtotal)}</span>
                </div>

                <div className="flex justify-between">
                  <span>Pan-India Courier Delivery</span>
                  {shippingFee === 0 ? (
                    <span className="font-bold text-emerald-700 uppercase tracking-wider text-[11px]">
                      FREE
                    </span>
                  ) : (
                    <span className="font-bold text-[#202321] font-mono">{formatCurrency(shippingFee)}</span>
                  )}
                </div>

                <div className="flex justify-between text-slate-500">
                  <span>Applicable GST (5%)</span>
                  <span className="font-medium text-slate-600">Included in MRP</span>
                </div>

                <div className="flex justify-between text-base font-heading font-bold text-[#202321] pt-3 border-t border-[#EAE4DC]">
                  <span>Total Amount</span>
                  <span className="text-[#202321] font-mono">{formatCurrency(totalPayable)}</span>
                </div>
              </div>

              {/* Proceed to Checkout CTA */}
              <div className="pt-2">
                <Link
                  href="/checkout"
                  className="w-full py-3.5 px-6 bg-[#202321] text-white text-xs font-bold tracking-widest uppercase rounded-xl shadow-sm hover:bg-black transition-all flex items-center justify-center gap-2 group"
                >
                  <Lock className="w-3.5 h-3.5 text-[#C6A66B]" />
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>

              {/* Security & Service Assurances */}
              <div className="pt-4 border-t border-[#EAE4DC] space-y-2.5 text-[11px] text-slate-600">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>256-Bit SSL Encrypted &amp; Secure Checkout</span>
                </div>
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Pan-India Doorstep Delivery (2–4 days South, 4–7 National)</span>
                </div>
                <div className="flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>7-Day Replacement Guarantee for transit defect</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
