"use client";

import Link from "next/link";
import Image from "next/image";
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight, ShieldCheck, Truck, RotateCcw } from "lucide-react";
import { useCart } from "@/context/cart-context";
import { formatCurrency } from "@/lib/utils";

export default function CartPage() {
  const { items, removeItem, updateQuantity, subtotal, totalItems } = useCart();

  const estimatedTax = subtotal * 0.05;
  const total = subtotal + estimatedTax;

  if (items.length === 0) {
    return (
      <div className="bg-[#F5F0E8] min-h-[70vh] flex flex-col items-center justify-center py-20 px-4 text-center">
        <div className="w-20 h-20 rounded-full bg-[#E9DFD1] flex items-center justify-center text-[#806C59] mb-4">
          <ShoppingBag className="w-10 h-10 opacity-60" />
        </div>
        <h1 className="font-heading text-3xl font-normal text-[#352A24]">
          Your Shopping Bag is Empty
        </h1>
        <p className="text-sm text-[#806C59] mt-2 max-w-md font-light">
          Your curation awaits. Discover our handcrafted bridal blouses, pure silk sarees, and bespoke celebratory ensembles.
        </p>
        <Link
          href="/shop"
          className="mt-6 inline-flex items-center gap-2 bg-[#713D45] text-white px-8 py-3.5 text-xs font-semibold tracking-widest uppercase hover:bg-[#713D45]/90 transition-colors shadow-md rounded"
        >
          <span>Explore Collections</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-[#F5F0E8] min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <span className="text-xs uppercase tracking-[0.3em] text-[#806C59] font-medium font-sans block mb-1">
            Shopping Bag
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-normal text-[#352A24]">
            Review Your Selection ({totalItems})
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Items Table (8 cols) */}
          <div className="lg:col-span-8 space-y-4">
            <div className="bg-white rounded-lg border border-[#927B6B]/20 overflow-hidden shadow-sm divide-y divide-[#927B6B]/15">
              {items.map((item) => (
                <div key={item.id} className="p-4 sm:p-6 flex flex-col sm:flex-row gap-4 sm:gap-6 items-start sm:items-center justify-between">
                  {/* Thumbnail and Info */}
                  <div className="flex gap-4 items-center flex-1 min-w-0">
                    <div className="relative w-20 h-24 rounded overflow-hidden bg-[#E9DFD1] flex-shrink-0">
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        className="object-cover"
                        sizes="80px"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/product/${item.productId}`}
                        className="font-heading text-base font-medium text-[#352A24] hover:text-[#713D45] transition-colors line-clamp-1"
                      >
                        {item.name}
                      </Link>
                      <div className="text-xs text-[#806C59] mt-0.5 space-x-2">
                        {item.size && <span>Size: {item.size}</span>}
                        {item.color && <span>• Color: {item.color}</span>}
                      </div>
                      <div className="text-xs font-semibold text-[#713D45] mt-1">
                        {formatCurrency(item.salePrice || item.price)}
                      </div>
                    </div>
                  </div>

                  {/* Quantity and Line Total */}
                  <div className="flex items-center justify-between w-full sm:w-auto sm:gap-6 pt-3 sm:pt-0 border-t sm:border-t-0 border-[#927B6B]/10">
                    <div className="flex items-center border border-[#927B6B]/40 rounded bg-[#F5F0E8]">
                      <button
                        onClick={() => updateQuantity(item.id, -1)}
                        className="p-1.5 text-[#806C59] hover:text-[#352A24] transition-colors"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-xs font-semibold text-[#352A24]">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.id, 1)}
                        className="p-1.5 text-[#806C59] hover:text-[#352A24] transition-colors"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-sm font-semibold text-[#352A24] text-right min-w-[90px]">
                      {formatCurrency((item.salePrice || item.price) * item.quantity)}
                    </div>

                    <button
                      onClick={() => removeItem(item.id)}
                      className="p-1.5 text-[#806C59] hover:text-[#713D45] transition-colors"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center pt-2">
              <Link
                href="/shop"
                className="text-xs font-semibold uppercase tracking-wider text-[#352A24] hover:text-[#713D45] transition-colors"
              >
                ← Continue Shopping
              </Link>
            </div>
          </div>

          {/* Order Summary Sidebar (4 cols) */}
          <div className="lg:col-span-4">
            <div className="bg-white rounded-lg border border-[#927B6B]/20 p-6 shadow-sm space-y-4">
              <h2 className="font-heading text-lg font-semibold text-[#352A24] border-b border-[#927B6B]/15 pb-3">
                Order Summary
              </h2>

              <div className="space-y-2 text-xs text-[#806C59]">
                <div className="flex justify-between">
                  <span>Bag Subtotal ({totalItems} items)</span>
                  <span className="font-medium text-[#352A24]">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Estimated GST (5%)</span>
                  <span className="font-medium text-[#352A24]">{formatCurrency(estimatedTax)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Standard Pan-India Shipping</span>
                  <span className="text-emerald-700 font-medium">Free</span>
                </div>
                <div className="flex justify-between text-base font-heading font-bold text-[#352A24] pt-3 border-t border-[#927B6B]/20">
                  <span>Payable Total</span>
                  <span className="text-[#713D45]">{formatCurrency(total)}</span>
                </div>
              </div>

              <div className="pt-2">
                <Link
                  href="/checkout"
                  className="w-full py-3.5 px-6 bg-[#713D45] text-white text-xs font-semibold tracking-widest uppercase rounded shadow hover:bg-[#713D45]/90 transition-all flex items-center justify-center gap-2"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="pt-4 border-t border-[#927B6B]/15 space-y-2.5 text-[11px] text-[#806C59]">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Secure 256-bit encrypted checkout</span>
                </div>
                <div className="flex items-center gap-2">
                  <Truck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Doorstep delivery across India in 7-10 business days</span>
                </div>
                <div className="flex items-center gap-2">
                  <RotateCcw className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Complimentary alteration support at Chennai Studio</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

