"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/context/cart-context";
import { FLAT_SHIPPING_FEE, FREE_SHIPPING_THRESHOLD, GIFT_WRAP_FEE } from "@/lib/constants";
import { formatCurrency, getEffectiveUnitPrice } from "@/lib/utils";
import {
  ShieldCheck,
  Lock,
  Loader2,
  ArrowRight,
  CheckCircle2,
  Truck,
  ArrowLeft,
  Sparkles,
  Tag,
  MapPin,
  CreditCard,
} from "lucide-react";
import { toast } from "sonner";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (response: unknown) => void) => void;
    };
  }
}

interface RazorpayFailureResponse {
  error?: {
    code?: string;
    description?: string;
    source?: string;
    step?: string;
    reason?: string;
    metadata?: {
      order_id?: string;
      payment_id?: string;
    };
  };
}

function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener("error", () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, clearCart } = useCart();

  const [loading, setLoading] = useState(false);
  const [giftWrap, setGiftWrap] = useState(false);
  const [giftMessage, setGiftMessage] = useState("");
  const [lastError, setLastError] = useState<string | null>(null);

  const isFreeShipping = subtotal >= FREE_SHIPPING_THRESHOLD;
  const shippingFee = isFreeShipping || subtotal === 0 ? 0 : FLAT_SHIPPING_FEE;
  const giftWrapFee = giftWrap ? GIFT_WRAP_FEE : 0;
  const estimatedTotal = subtotal + shippingFee + giftWrapFee;

  const handleMagicCheckout = async () => {
    if (items.length === 0) {
      toast.error("Your shopping bag is empty.");
      router.push("/shop");
      return;
    }

    setLoading(true);
    setLastError(null);

    try {
      const scriptLoaded = await loadRazorpayCheckoutScript();
      if (!scriptLoaded || !window.Razorpay) {
        throw new Error(
          "Unable to load Razorpay Magic Checkout. Please check your connection and try again."
        );
      }

      const res = await fetch("/api/storefront/magic-checkout/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({
            variantId: i.sku || i.productId,
            productId: i.productId,
            quantity: i.quantity,
          })),
          giftWrap,
          giftMessage: giftMessage.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Unable to start Magic Checkout.");
      }

      const rzpKey =
        data.paymentIntent?.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;

      if (!data.paymentIntent?.gatewayOrderId || !rzpKey) {
        throw new Error(
          "Razorpay payment gateway is not properly configured on the server."
        );
      }

      await new Promise<void>((resolve, reject) => {
        const rzp = new window.Razorpay!({
          key: rzpKey,
          amount: data.paymentIntent.amountInPaise,
          currency: data.paymentIntent.currency || "INR",
          name: "Toyque",
          description: `Order ${data.orderNumber}`,
          order_id: data.paymentIntent.gatewayOrderId,
          // Razorpay Magic Checkout (one-click address, coupons, and prepaid payment)
          one_click_checkout: true,
          show_coupons: true,
          notes: {
            orderNumber: data.orderNumber,
          },
          theme: {
            color: "#460329",
          },
          handler: async (rzpResponse: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            try {
              const verifyRes = await fetch("/api/storefront/payment/verify", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  orderNumber: data.orderNumber,
                  razorpay_order_id: rzpResponse.razorpay_order_id,
                  razorpay_payment_id: rzpResponse.razorpay_payment_id,
                  razorpay_signature: rzpResponse.razorpay_signature,
                }),
              });
              const verifyData = await verifyRes.json();
              if (!verifyRes.ok || !verifyData.verified) {
                reject(
                  new Error(
                    verifyData.error || "Payment verification failed."
                  )
                );
                return;
              }
              clearCart();
              toast.success(`Payment confirmed! Order ${data.orderNumber} placed.`);
              router.push(`/order-confirmation/${data.orderNumber}`);
              resolve();
            } catch (verifyErr) {
              reject(verifyErr);
            }
          },
          modal: {
            ondismiss: () => {
              reject(
                new Error(
                  `Checkout closed for order ${data.orderNumber}. You can retry anytime.`
                )
              );
            },
          },
        });

        rzp.on("payment.failed", (rawResp: unknown) => {
          const resp = rawResp as RazorpayFailureResponse;
          const err = resp?.error;
          console.error("[RAZORPAY MAGIC CHECKOUT PAYMENT FAILED]", {
            code: err?.code,
            reason: err?.reason,
            step: err?.step,
            source: err?.source,
            description: err?.description,
            metadata: err?.metadata,
          });
          const detail = err?.description
            ? err.code
              ? `${err.description} (${err.code})`
              : err.description
            : "Payment failed. Please try again.";
          reject(new Error(detail));
        });

        rzp.open();
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Could not complete checkout. Please try again.";
      setLastError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="bg-[#FAF8F4] min-h-[65vh] flex flex-col items-center justify-center p-8 text-center border-b border-[#EAE4DC]">
        <h2 className="font-heading text-2xl font-bold text-[#202321]">
          No creations to checkout
        </h2>
        <p className="text-xs text-slate-500 mt-2">
          Your shopping bag is currently empty.
        </p>
        <Link
          href="/shop"
          className="mt-6 bg-[#202321] text-white px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-black transition-colors shadow-xs"
        >
          Return to Collections
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-[#FAF8F4] min-h-screen border-b border-[#EAE4DC]">
      {/* Top Bar */}
      <div className="bg-white border-b border-[#EAE4DC] py-4 sticky top-0 z-20 shadow-2xs">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <Link
            href="/cart"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#202321] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Back to Bag</span>
          </Link>

          <Link href="/" className="flex items-center justify-center">
            <span className="font-serif text-xl sm:text-2xl font-bold text-[#202321] tracking-tight">
              Toyque
            </span>
          </Link>

          <div className="flex items-center gap-2 text-[11px] font-semibold">
            <span className="text-emerald-700 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span className="hidden md:inline">1. Bag</span>
            </span>
            <span className="text-slate-300">/</span>
            <span className="text-[#202321] font-bold flex items-center gap-1">
              <span className="w-4 h-4 rounded-full bg-[#202321] text-white text-[10px] flex items-center justify-center">
                2
              </span>
              <span>Magic Checkout</span>
            </span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Bag Summary & Gift Wrap */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#EAE4DC] shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-[#EAE4DC] pb-3">
                <h1 className="font-heading text-lg font-bold text-[#202321]">
                  Your Bag ({items.length} {items.length === 1 ? "item" : "items"})
                </h1>
                <Link
                  href="/cart"
                  className="text-xs font-semibold text-[#B38B45] hover:underline"
                >
                  Edit Bag
                </Link>
              </div>

              <div className="divide-y divide-[#EAE4DC]">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="py-3.5 first:pt-0 last:pb-0 flex gap-3.5 items-center"
                  >
                    <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-[#FAF8F5] border border-[#EAE4DC] shrink-0 p-1">
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        className="object-contain"
                        sizes="56px"
                      />
                    </div>
                    <div className="flex-1 min-w-0 text-xs">
                      <p className="font-semibold text-[#202321] truncate">
                        {item.name}
                      </p>
                      <p className="text-slate-500 text-[11px] mt-0.5">
                        Qty: {item.quantity}
                        {item.size && item.size !== "Standard" ? ` • ${item.size}` : ""}
                        {item.color ? ` • ${item.color}` : ""}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-[#202321] font-mono shrink-0">
                      {formatCurrency(
                        getEffectiveUnitPrice(item.price, item.salePrice) *
                          item.quantity
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Optional Gift Wrap */}
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#EAE4DC] shadow-2xs space-y-3">
              <div className="flex items-start gap-2.5">
                <input
                  type="checkbox"
                  id="giftWrap"
                  checked={giftWrap}
                  onChange={(e) => setGiftWrap(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded text-[#202321] focus:ring-[#B38B45] border-[#EAE4DC]"
                />
                <label
                  htmlFor="giftWrap"
                  className="text-xs sm:text-sm text-[#202321] select-none cursor-pointer font-semibold"
                >
                  Add Toyque gift wrapping &amp; personal note (+₹{GIFT_WRAP_FEE})
                </label>
              </div>
              {giftWrap && (
                <textarea
                  rows={2}
                  value={giftMessage}
                  onChange={(e) => setGiftMessage(e.target.value)}
                  maxLength={300}
                  placeholder="Write a personal birthday or celebration message..."
                  className="w-full bg-[#FAF8F5] border border-[#EAE4DC] rounded-xl p-2.5 text-xs text-[#202321] outline-none focus:border-[#B38B45]"
                />
              )}
            </div>

            {/* How Magic Checkout Works */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="bg-white p-4 rounded-xl border border-[#EAE4DC] space-y-1.5">
                <MapPin className="w-4 h-4 text-[#B38B45]" />
                <p className="font-bold text-[#202321]">Saved Address</p>
                <p className="text-slate-500 text-[11px] leading-relaxed">
                  Select or enter your delivery address directly inside Razorpay.
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-[#EAE4DC] space-y-1.5">
                <Tag className="w-4 h-4 text-[#B38B45]" />
                <p className="font-bold text-[#202321]">Apply Coupons</p>
                <p className="text-slate-500 text-[11px] leading-relaxed">
                  Available promo codes appear automatically in Magic Checkout.
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-[#EAE4DC] space-y-1.5">
                <CreditCard className="w-4 h-4 text-[#B38B45]" />
                <p className="font-bold text-[#202321]">Prepaid Only</p>
                <p className="text-slate-500 text-[11px] leading-relaxed">
                  Pay fast via UPI, Credit/Debit Card, or Netbanking.
                </p>
              </div>
            </div>
          </div>

          {/* Right: Order Total & Magic Checkout Trigger */}
          <div className="lg:col-span-5">
            <div className="bg-white p-6 rounded-2xl border border-[#EAE4DC] shadow-2xs space-y-5 sticky top-24">
              <div className="flex items-center justify-between border-b border-[#EAE4DC] pb-3">
                <h2 className="font-heading text-lg font-bold text-[#202321]">
                  Order Summary
                </h2>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800">
                  <Sparkles className="w-3 h-3" />
                  1-Click
                </span>
              </div>

              <div className="space-y-2.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Items Subtotal</span>
                  <span className="font-mono text-[#202321]">
                    {formatCurrency(subtotal)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Pan-India Shipping</span>
                  <span className="font-bold text-emerald-700">
                    {shippingFee === 0 ? "FREE" : formatCurrency(shippingFee)}
                  </span>
                </div>
                {giftWrap && (
                  <div className="flex justify-between">
                    <span>Gift Wrapping</span>
                    <span className="font-mono text-[#202321]">
                      {formatCurrency(giftWrapFee)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-slate-500">
                  <span>Coupons</span>
                  <span>Apply inside checkout</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Applicable Taxes (GST)</span>
                  <span>As per product</span>
                </div>
                <div className="flex justify-between text-base font-heading font-bold text-[#202321] pt-3 border-t border-[#EAE4DC]">
                  <span>Estimated Total</span>
                  <span className="font-mono">{formatCurrency(estimatedTotal)}</span>
                </div>
              </div>

              {lastError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs leading-relaxed">
                  {lastError}
                </div>
              )}

              <button
                type="button"
                onClick={handleMagicCheckout}
                disabled={loading}
                className="w-full py-3.5 px-6 bg-[#202321] text-white text-xs font-bold tracking-widest uppercase rounded-xl shadow-sm hover:bg-black transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 group cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#C6A66B]" />
                    <span>Opening Magic Checkout...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5 text-[#C6A66B]" />
                    <span>Proceed with Magic Checkout</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </>
                )}
              </button>

              <div className="pt-3 border-t border-[#EAE4DC] space-y-2 text-[11px] text-slate-500">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Secured by Razorpay Magic Checkout (Prepaid only)</span>
                </div>
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Free delivery on orders above ₹{FREE_SHIPPING_THRESHOLD}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
