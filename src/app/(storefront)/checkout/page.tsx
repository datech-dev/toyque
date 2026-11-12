"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/context/cart-context";
import { formatCurrency } from "@/lib/utils";
import { ShieldCheck, Lock, CreditCard, Banknote, Loader2, ArrowRight, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, clearCart } = useCart();

  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "CARD" | "COD">("UPI");

  // Form State
  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    email: "",
    line1: "",
    line2: "",
    city: "",
    state: "Tamil Nadu",
    pincode: "",
    notes: "",
  });

  const estimatedTax = subtotal * 0.05;
  const total = subtotal + estimatedTax;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    if (items.length === 0) {
      toast.error("Your shopping bag is empty.");
      router.push("/shop");
      return;
    }

    if (!formData.fullName.trim() || !formData.phone.trim()) {
      toast.error("Please enter your name and phone number.");
      return;
    }

    if (!formData.line1.trim() || !formData.city.trim() || !formData.pincode.trim()) {
      toast.error("Please fill out complete delivery address details.");
      return;
    }

    setLoading(true);

    try {
      const orderPayload = {
        customer: {
          fullName: formData.fullName.trim(),
          phone: formData.phone.trim(),
          email: formData.email.trim() || undefined,
          line1: formData.line1.trim(),
          line2: formData.line2.trim() || undefined,
          city: formData.city.trim(),
          state: formData.state.trim(),
          pincode: formData.pincode.trim(),
          notes: formData.notes.trim() || undefined,
        },
        items: items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          size: i.size,
          color: i.color,
        })),
        paymentMethod: paymentMethod === "COD" ? "COD" : paymentMethod === "UPI" ? "UPI" : "CARD",
        paymentReference: paymentMethod !== "COD" ? `ONLINE-${Date.now()}` : undefined,
      };

      const res = await fetch("/api/storefront/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderPayload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Order creation failed.");
      }

      // Order created successfully
      clearCart();
      toast.success(`Order ${data.orderNumber} placed successfully!`);
      router.push(`/order-confirmation/${data.orderNumber}`);
    } catch (err: any) {
      toast.error(err?.message || "Could not complete order. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="bg-[#F5F0E8] min-h-[60vh] flex flex-col items-center justify-center p-8 text-center">
        <h2 className="font-heading text-2xl font-bold text-[#352A24]">No items to checkout</h2>
        <p className="text-xs text-[#806C59] mt-2">Your shopping bag is empty.</p>
        <Link
          href="/shop"
          className="mt-4 bg-[#713D45] text-white px-6 py-2.5 rounded text-xs font-semibold uppercase tracking-wider"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-[#F5F0E8] min-h-screen py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <span className="text-xs uppercase tracking-[0.3em] text-[#806C59] font-medium font-sans block mb-1">
            Frictionless Checkout
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-normal text-[#352A24]">
            Shipping & Payment
          </h1>
        </div>

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Left Form (7 cols) */}
          <div className="lg:col-span-7 space-y-8">
            {/* 1. Customer Information */}
            <div className="bg-white p-6 rounded-lg border border-[#927B6B]/20 shadow-sm space-y-4">
              <h2 className="font-heading text-lg font-semibold text-[#352A24] border-b border-[#927B6B]/15 pb-2">
                1. Customer Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-[#352A24] font-medium mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    name="fullName"
                    required
                    value={formData.fullName}
                    onChange={handleInputChange}
                    placeholder="e.g. Priya Sundaram"
                    className="w-full bg-[#F5F0E8] border border-[#927B6B]/30 rounded p-2.5 text-xs text-[#352A24] outline-none focus:border-[#713D45]"
                  />
                </div>
                <div>
                  <label className="block text-[#352A24] font-medium mb-1">
                    Mobile Phone * (for WhatsApp delivery updates)
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    required
                    value={formData.phone}
                    onChange={handleInputChange}
                    placeholder="+91 98401 23456"
                    className="w-full bg-[#F5F0E8] border border-[#927B6B]/30 rounded p-2.5 text-xs text-[#352A24] outline-none focus:border-[#713D45]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[#352A24] font-medium mb-1">
                    Email Address (for invoice & tracking receipts)
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="priya@example.com"
                    className="w-full bg-[#F5F0E8] border border-[#927B6B]/30 rounded p-2.5 text-xs text-[#352A24] outline-none focus:border-[#713D45]"
                  />
                </div>
              </div>
            </div>

            {/* 2. Delivery Address */}
            <div className="bg-white p-6 rounded-lg border border-[#927B6B]/20 shadow-sm space-y-4">
              <h2 className="font-heading text-lg font-semibold text-[#352A24] border-b border-[#927B6B]/15 pb-2">
                2. Shipping Address
              </h2>
              <div className="space-y-4 text-xs">
                <div>
                  <label className="block text-[#352A24] font-medium mb-1">
                    Street Address / Flat / Building *
                  </label>
                  <input
                    type="text"
                    name="line1"
                    required
                    value={formData.line1}
                    onChange={handleInputChange}
                    placeholder="Flat 4B, Emerald Heights, TTK Road"
                    className="w-full bg-[#F5F0E8] border border-[#927B6B]/30 rounded p-2.5 text-xs text-[#352A24] outline-none focus:border-[#713D45]"
                  />
                </div>
                <div>
                  <label className="block text-[#352A24] font-medium mb-1">
                    Landmark / Locality (Optional)
                  </label>
                  <input
                    type="text"
                    name="line2"
                    value={formData.line2}
                    onChange={handleInputChange}
                    placeholder="Near Alwarpet Signal"
                    className="w-full bg-[#F5F0E8] border border-[#927B6B]/30 rounded p-2.5 text-xs text-[#352A24] outline-none focus:border-[#713D45]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[#352A24] font-medium mb-1">
                      City *
                    </label>
                    <input
                      type="text"
                      name="city"
                      required
                      value={formData.city}
                      onChange={handleInputChange}
                      placeholder="Chennai"
                      className="w-full bg-[#F5F0E8] border border-[#927B6B]/30 rounded p-2.5 text-xs text-[#352A24] outline-none focus:border-[#713D45]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#352A24] font-medium mb-1">
                      State *
                    </label>
                    <select
                      name="state"
                      value={formData.state}
                      onChange={handleInputChange}
                      className="w-full bg-[#F5F0E8] border border-[#927B6B]/30 rounded p-2.5 text-xs text-[#352A24] outline-none focus:border-[#713D45]"
                    >
                      <option value="Tamil Nadu">Tamil Nadu</option>
                      <option value="Karnataka">Karnataka</option>
                      <option value="Kerala">Kerala</option>
                      <option value="Andhra Pradesh">Andhra Pradesh</option>
                      <option value="Telangana">Telangana</option>
                      <option value="Maharashtra">Maharashtra</option>
                      <option value="Delhi">Delhi</option>
                      <option value="Other">Other State</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[#352A24] font-medium mb-1">
                      PIN Code *
                    </label>
                    <input
                      type="text"
                      name="pincode"
                      required
                      value={formData.pincode}
                      onChange={handleInputChange}
                      placeholder="600018"
                      className="w-full bg-[#F5F0E8] border border-[#927B6B]/30 rounded p-2.5 text-xs text-[#352A24] outline-none focus:border-[#713D45]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[#352A24] font-medium mb-1">
                    Atelier / Delivery Instructions (Optional)
                  </label>
                  <textarea
                    name="notes"
                    rows={2}
                    value={formData.notes}
                    onChange={handleInputChange}
                    placeholder="e.g. Please leave blouse margins open / Call before delivery"
                    className="w-full bg-[#F5F0E8] border border-[#927B6B]/30 rounded p-2.5 text-xs text-[#352A24] outline-none focus:border-[#713D45]"
                  />
                </div>
              </div>
            </div>

            {/* 3. Payment Method */}
            <div className="bg-white p-6 rounded-lg border border-[#927B6B]/20 shadow-sm space-y-4">
              <h2 className="font-heading text-lg font-semibold text-[#352A24] border-b border-[#927B6B]/15 pb-2">
                3. Payment Method
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("UPI")}
                  className={`p-4 rounded-lg border text-left transition-all flex flex-col justify-between ${
                    paymentMethod === "UPI"
                      ? "border-[#713D45] bg-[#713D45]/5 text-[#713D45]"
                      : "border-[#927B6B]/30 bg-white text-[#352A24] hover:border-[#713D45]"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-xs">UPI / GPay / PhonePe</span>
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <p className="text-[10px] text-[#806C59]">Instant UPI payment confirmation</p>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("CARD")}
                  className={`p-4 rounded-lg border text-left transition-all flex flex-col justify-between ${
                    paymentMethod === "CARD"
                      ? "border-[#713D45] bg-[#713D45]/5 text-[#713D45]"
                      : "border-[#927B6B]/30 bg-white text-[#352A24] hover:border-[#713D45]"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-xs">Cards / Net Banking</span>
                    <Lock className="w-4 h-4" />
                  </div>
                  <p className="text-[10px] text-[#806C59]">All major Debit & Credit Cards</p>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("COD")}
                  className={`p-4 rounded-lg border text-left transition-all flex flex-col justify-between ${
                    paymentMethod === "COD"
                      ? "border-[#713D45] bg-[#713D45]/5 text-[#713D45]"
                      : "border-[#927B6B]/30 bg-white text-[#352A24] hover:border-[#713D45]"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-xs">Cash on Delivery</span>
                    <Banknote className="w-4 h-4" />
                  </div>
                  <p className="text-[10px] text-[#806C59]">Pay at your doorstep upon receipt</p>
                </button>
              </div>
            </div>
          </div>

          {/* Right Summary (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white p-6 rounded-lg border border-[#927B6B]/20 shadow-sm space-y-4">
              <h2 className="font-heading text-lg font-semibold text-[#352A24] border-b border-[#927B6B]/15 pb-2">
                Order Review ({items.length} items)
              </h2>

              <div className="divide-y divide-[#927B6B]/10 max-h-60 overflow-y-auto pr-1 space-y-3">
                {items.map((item) => (
                  <div key={item.id} className="pt-3 first:pt-0 flex gap-3 items-center">
                    <div className="relative w-12 h-14 rounded overflow-hidden bg-[#E9DFD1] flex-shrink-0">
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        className="object-cover"
                        sizes="48px"
                      />
                    </div>
                    <div className="flex-1 min-w-0 text-xs">
                      <p className="font-medium text-[#352A24] truncate">{item.name}</p>
                      <p className="text-[#806C59] text-[11px]">
                        Qty: {item.quantity} {item.size && `• Size: ${item.size}`}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#713D45]">
                      {formatCurrency((item.salePrice || item.price) * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-[#927B6B]/15 space-y-2 text-xs text-[#806C59]">
                <div className="flex justify-between">
                  <span>Bag Subtotal</span>
                  <span className="font-medium text-[#352A24]">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Estimated GST (5%)</span>
                  <span className="font-medium text-[#352A24]">{formatCurrency(estimatedTax)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span className="text-emerald-700 font-medium">Complimentary</span>
                </div>
                <div className="flex justify-between text-base font-heading font-bold text-[#352A24] pt-3 border-t border-[#927B6B]/20">
                  <span>Payable Amount</span>
                  <span className="text-[#713D45]">{formatCurrency(total)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 px-6 bg-[#713D45] text-white text-xs font-semibold tracking-widest uppercase rounded shadow-lg hover:bg-[#713D45]/90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying Stock & Securing Order...</span>
                  </>
                ) : (
                  <>
                    <span>Confirm Order ({formatCurrency(total)})</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="pt-3 text-[11px] text-[#806C59] text-center flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Authorized transactional stock lock applied</span>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

