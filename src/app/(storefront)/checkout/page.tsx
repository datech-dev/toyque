"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/context/cart-context";
import { FLAT_SHIPPING_FEE, FREE_SHIPPING_THRESHOLD, GIFT_WRAP_FEE } from "@/lib/constants";
import { formatCurrency, getEffectiveUnitPrice } from "@/lib/utils";
import {
  ShieldCheck,
  Lock,
  CreditCard,
  Banknote,
  Loader2,
  ArrowRight,
  CheckCircle2,
  MapPin,
  Plus,
  Truck,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { getSavedAddressesAction, createSavedAddressAction } from "@/actions/address.actions";
import { getCustomerProfileAction } from "@/actions/customer-account.actions";
import { checkPincodeServiceability, PincodeCheckResult } from "@/actions/delivery.actions";
import { validateStorefrontCouponAction } from "@/actions/coupon.actions";
import {
  AddressFormModal,
  type SavedAddressRecord,
  type AddressFormPayload,
} from "@/components/storefront/AddressFormModal";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (response: unknown) => void) => void;
    };
  }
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
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "CARD" | "COD">("UPI");
  const [isMobileSummaryExpanded, setIsMobileSummaryExpanded] = useState(false);

  // Saved Addresses State
  const [savedAddresses, setSavedAddresses] = useState<SavedAddressRecord[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [isAuthenticatedCustomer, setIsAuthenticatedCustomer] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [saveToAccount, setSaveToAccount] = useState(false);
  const [whatsappConsent, setWhatsappConsent] = useState(false); // Unchecked by default
  const [marketingConsent, setMarketingConsent] = useState(false); // Unchecked by default
  const [pincodeStatus, setPincodeStatus] = useState<PincodeCheckResult | null>(null);

  // Coupon & Gift Wrap State
  const [couponInput, setCouponInput] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
    description: string | null;
  } | null>(null);
  const [giftWrap, setGiftWrap] = useState(false);
  const [giftMessage, setGiftMessage] = useState("");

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

  // Require authentication and load saved profile/addresses for authenticated customer
  useEffect(() => {
    let mounted = true;
    Promise.all([getCustomerProfileAction(), getSavedAddressesAction()])
      .then(([profileRes, addrRes]) => {
        if (!mounted) return;

        if (!profileRes.success || !profileRes.data) {
          router.replace("/login?callbackUrl=%2Fcheckout");
          return;
        }

        setIsAuthenticatedCustomer(true);
        const profile = profileRes.data;
        setFormData((prev) => ({
          ...prev,
          fullName: prev.fullName || profile.fullName || "",
          phone: prev.phone || profile.mobileNumber || "",
          email:
            prev.email ||
            (profile.email && !profile.email.endsWith("@phone.toyque.local")
              ? profile.email
              : ""),
        }));

        if (addrRes.success && addrRes.data && addrRes.data.length > 0) {
          setSavedAddresses(addrRes.data as SavedAddressRecord[]);
          const defaultAddr = addrRes.data.find((a: any) => a.isDefault) || addrRes.data[0];
          if (defaultAddr) {
            setSelectedAddressId(defaultAddr.id);
            setFormData((prev) => ({
              ...prev,
              fullName: defaultAddr.recipientName || prev.fullName,
              phone: defaultAddr.phone || prev.phone,
              line1: defaultAddr.line1,
              line2: defaultAddr.line2 || "",
              city: defaultAddr.city,
              state: defaultAddr.state,
              pincode: defaultAddr.pincode,
            }));
          }
        }
        setAuthChecking(false);
      })
      .catch(() => {
        if (mounted) {
          router.replace("/login?callbackUrl=%2Fcheckout");
        }
      });
    return () => {
      mounted = false;
    };
  }, [router]);

  // Validate pincode serviceability dynamically
  useEffect(() => {
    let active = true;
    const cleanPin = formData.pincode.trim();
    if (cleanPin.length === 6 && /^\d{6}$/.test(cleanPin)) {
      checkPincodeServiceability(cleanPin, subtotal).then((res) => {
        if (active) setPincodeStatus(res);
      });
      if (!selectedAddressId) {
        fetch(`/api/location/pincode/${cleanPin}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((json) => {
            if (!active || !json?.success || !json?.data?.found) return;
            setFormData((prev) => ({
              ...prev,
              city: prev.city || json.data.city || "",
              state: json.data.state || prev.state,
            }));
          })
          .catch(() => {});
      }
    } else {
      Promise.resolve().then(() => {
        if (active) setPincodeStatus(null);
      });
    }
    return () => {
      active = false;
    };
  }, [formData.pincode, subtotal, selectedAddressId]);

  const selectSavedAddress = (addr: any) => {
    setSelectedAddressId(addr.id);
    setFormData((prev) => ({
      ...prev,
      fullName: addr.recipientName || prev.fullName,
      phone: addr.phone || prev.phone,
      line1: addr.line1,
      line2: addr.line2 || "",
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
    }));
  };

  const handleManualAddressMode = () => {
    setSelectedAddressId(null);
    setFormData((prev) => ({
      ...prev,
      line1: "",
      line2: "",
      city: "",
      pincode: "",
    }));
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Shipping & Discount Calculations (authoritative values are always recomputed server-side)
  const freeShippingThreshold = FREE_SHIPPING_THRESHOLD;
  const discountAmount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const netSubtotal = Math.max(0, subtotal - discountAmount);
  const isFreeShipping = netSubtotal >= freeShippingThreshold;
  const shippingFee = isFreeShipping || netSubtotal === 0 ? 0 : FLAT_SHIPPING_FEE;
  const giftWrapFee = giftWrap ? GIFT_WRAP_FEE : 0;
  const total = netSubtotal + shippingFee + giftWrapFee;

  const handleApplyCoupon = async () => {
    const code = couponInput.trim();
    if (!code) return;
    setCouponLoading(true);
    try {
      const response = await fetch("/api/promotions/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          couponCode: code,
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.sku || i.productId,
            sku: i.sku,
            quantity: i.quantity,
          })),
          shippingState: formData.state.trim() || null,
          shippingPincode: formData.pincode.trim() || null,
        }),
      });
      const json = await response.json();
      if (!response.ok || !json.success || !json.data) {
        toast.error(json?.error || "Invalid or ineligible coupon code.");
        setAppliedCoupon(null);
      } else {
        const firstPromo = json.data.appliedPromotions?.[0];
        const appliedTotal = Number(json.data.totalDiscount ?? 0);
        setAppliedCoupon({
          code: firstPromo?.code || code.toUpperCase(),
          discountAmount: appliedTotal,
          description: firstPromo?.description || null,
        });
        toast.success(
          `Coupon ${firstPromo?.code || code.toUpperCase()} applied (-${formatCurrency(appliedTotal)})`
        );
      }
    } finally {
      setCouponLoading(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    if (authChecking) {
    return (
      <div className="bg-[#FAF8F4] min-h-[65vh] flex flex-col items-center justify-center p-8 text-center border-b border-[#EAE4DC]">
        <Loader2 className="w-6 h-6 animate-spin text-[#202321] mb-3" />
        <p className="text-xs text-slate-600 font-medium">
          Preparing your secure checkout...
        </p>
      </div>
    );
  }

  if (items.length === 0) {
      toast.error("Your shopping bag is empty.");
      router.push("/shop");
      return;
    }

    if (!formData.fullName.trim() || !formData.phone.trim()) {
      toast.error("Please enter your recipient name and phone number.");
      return;
    }

    if (!formData.line1.trim() || !formData.city.trim() || !formData.pincode.trim()) {
      toast.error("Please fill out complete delivery address details.");
      return;
    }

    if (!/^\d{6}$/.test(formData.pincode.trim())) {
      toast.error("Please enter a valid 6-digit Indian PIN code.");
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
          transactionalOptIn: whatsappConsent,
          marketingOptIn: marketingConsent,
        },
        items: items.map((i) => ({
          variantId: i.sku || i.productId,
          productId: i.productId,
          quantity: i.quantity,
        })),
        paymentMethod: paymentMethod === "COD" ? "COD" : paymentMethod === "UPI" ? "UPI" : "CARD",
        couponCode: appliedCoupon?.code || undefined,
        giftWrap,
        giftMessage: giftMessage.trim() || undefined,
      };

      const res = await fetch("/api/storefront/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderPayload),
      });

      const data = await res.json();

      if (res.status === 401) {
        toast.error("Please sign in to complete your order.");
        router.push("/login?callbackUrl=%2Fcheckout");
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || "Order creation failed.");
      }

      // Save address if opted in
      if (saveToAccount && !selectedAddressId) {
        createSavedAddressAction({
          recipientName: formData.fullName.trim(),
          phone: formData.phone.trim(),
          line1: formData.line1.trim(),
          line2: formData.line2.trim() || undefined,
          city: formData.city.trim(),
          state: formData.state.trim(),
          pincode: formData.pincode.trim(),
          isDefault: savedAddresses.length === 0,
        }).catch(() => {});
      }

      // Order created successfully
      if (paymentMethod !== "COD" && data.paymentIntent?.gatewayOrderId) {
        const scriptLoaded = await loadRazorpayCheckoutScript();
        const rzpKey =
          data.paymentIntent.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;

        if (!scriptLoaded || !window.Razorpay || !rzpKey) {
          throw new Error(
            "Unable to load Razorpay payment gateway. Please try again."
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
            prefill: {
              name: formData.fullName.trim(),
              email: formData.email.trim() || undefined,
              contact: formData.phone.trim(),
            },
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
                    `Payment cancelled for order ${data.orderNumber}. You can retry payment.`
                  )
                );
              },
            },
          });

          rzp.on("payment.failed", (resp: any) => {
            reject(
              new Error(
                resp?.error?.description ||
                  "Payment failed. Please try again."
              )
            );
          });

          rzp.open();
        });
        return;
      }

      clearCart();
      toast.success(`Order ${data.orderNumber} placed successfully!`);
      router.push(`/order-confirmation/${data.orderNumber}`);
    } catch (err: any) {
      toast.error(err?.message || "Could not complete order. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (authChecking) {
    return (
      <div className="bg-[#FAF8F4] min-h-[65vh] flex flex-col items-center justify-center p-8 text-center border-b border-[#EAE4DC]">
        <Loader2 className="w-6 h-6 animate-spin text-[#202321] mb-3" />
        <p className="text-xs text-slate-600 font-medium">
          Preparing your secure checkout...
        </p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="bg-[#FAF8F4] min-h-[65vh] flex flex-col items-center justify-center p-8 text-center border-b border-[#EAE4DC]">
        <h2 className="font-heading text-2xl font-bold text-[#202321]">No creations to checkout</h2>
        <p className="text-xs text-slate-500 mt-2">Your shopping bag is currently empty.</p>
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
      {/* 1. Distraction-Free Checkout Top Header */}
      <div className="bg-white border-b border-[#EAE4DC] py-4 sticky top-0 z-20 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <Link
            href="/cart"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#202321] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Back to Bag</span>
          </Link>

          {/* Centered Brand Logo */}
          <Link href="/" className="flex items-center justify-center">
            <span className="font-serif text-xl sm:text-2xl font-bold text-[#202321] tracking-tight">
              Toyque
            </span>
          </Link>

          {/* 3-Step Checkout Progress Indicators */}
          <div className="flex items-center gap-2 sm:gap-4 text-[11px] font-semibold">
            <span className="text-emerald-700 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span className="hidden md:inline">1. Bag</span>
            </span>
            <span className="text-slate-300">/</span>
            <span className="text-[#202321] font-bold flex items-center gap-1">
              <span className="w-4 h-4 rounded-full bg-[#202321] text-white text-[10px] flex items-center justify-center">
                2
              </span>
              <span>Checkout</span>
            </span>
            <span className="text-slate-300">/</span>
            <span className="text-slate-400 hidden sm:inline">3. Confirm</span>
          </div>
        </div>
      </div>

      {/* 2. Mobile Expandable Order Summary Banner */}
      <div className="lg:hidden bg-white border-b border-[#EAE4DC] px-4 py-3">
        <button
          type="button"
          onClick={() => setIsMobileSummaryExpanded(!isMobileSummaryExpanded)}
          className="w-full flex items-center justify-between text-xs font-semibold text-[#202321]"
        >
          <div className="flex items-center gap-2">
            <span>Order Summary ({items.length} {items.length === 1 ? "item" : "items"})</span>
            {isMobileSummaryExpanded ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </div>
          <span className="font-bold font-mono">{formatCurrency(total)}</span>
        </button>

        {isMobileSummaryExpanded && (
          <div className="pt-3 mt-3 border-t border-[#EAE4DC] space-y-2.5 text-xs">
            <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item.id} className="py-2 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-[#FAF8F5] border border-[#EAE4DC] shrink-0 p-1">
                      <Image src={item.image} alt={item.name} fill className="object-contain" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-800">{item.name}</p>
                      <p className="text-[10px] text-slate-400">Qty: {item.quantity}</p>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-slate-900 shrink-0">
                    {formatCurrency(getEffectiveUnitPrice(item.price, item.salePrice) * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-1 text-slate-600">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span>{shippingFee === 0 ? "FREE" : formatCurrency(shippingFee)}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 3. Main Checkout Form & Summary Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Left Checkout Sections (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            {/* Section 1: Customer Contact Details */}
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#EAE4DC] shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-[#EAE4DC] pb-3">
                <h2 className="font-heading text-base sm:text-lg font-bold text-[#202321] flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-[#202321] text-white text-[11px] flex items-center justify-center font-bold">
                    1
                  </span>
                  <span>Contact Information</span>
                </h2>
                <span className="text-[11px] text-slate-400 font-medium">* Required</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    name="fullName"
                    required
                    value={formData.fullName}
                    onChange={handleInputChange}
                    placeholder="e.g. Priya Sundaram"
                    className="w-full bg-[#FAF8F5] border border-[#EAE4DC] rounded-xl p-2.5 text-xs text-[#202321] outline-none focus:border-[#B38B45]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Mobile Phone * (for courier delivery SMS)
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    required
                    maxLength={14}
                    value={formData.phone}
                    onChange={handleInputChange}
                    placeholder="+91 98401 23456"
                    className="w-full bg-[#FAF8F5] border border-[#EAE4DC] rounded-xl p-2.5 text-xs text-[#202321] font-mono outline-none focus:border-[#B38B45]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-slate-700 font-semibold mb-1">
                    Email Address (for tax invoice &amp; dispatch tracking)
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="priya@example.com"
                    className="w-full bg-[#FAF8F5] border border-[#EAE4DC] rounded-xl p-2.5 text-xs text-[#202321] outline-none focus:border-[#B38B45]"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Delivery Address */}
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#EAE4DC] shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-[#EAE4DC] pb-3">
                <h2 className="font-heading text-base sm:text-lg font-bold text-[#202321] flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-[#202321] text-white text-[11px] flex items-center justify-center font-bold">
                    2
                  </span>
                  <span>Delivery Address</span>
                </h2>
                <div className="flex items-center gap-3">
                  {isAuthenticatedCustomer && (
                    <button
                      type="button"
                      onClick={() => setIsAddressModalOpen(true)}
                      className="text-xs font-bold text-[#1E2251] bg-[#FFC93C]/35 hover:bg-[#FFC93C] px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add New Address</span>
                    </button>
                  )}
                  {savedAddresses.length > 0 && selectedAddressId && (
                    <button
                      type="button"
                      onClick={handleManualAddressMode}
                      className="text-xs font-semibold text-[#B38B45] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>Enter manually</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Saved Address Cards */}
              {savedAddresses.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                    Choose from saved addresses:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {savedAddresses.map((addr) => {
                      const isSelected = selectedAddressId === addr.id;
                      const typeLabel =
                        addr.addressType === "WORK"
                          ? "Work"
                          : addr.addressType === "OTHER"
                            ? addr.customAddressLabel || "Other"
                            : "Home";
                      return (
                        <div
                          key={addr.id}
                          onClick={() => selectSavedAddress(addr)}
                          className={`p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                            isSelected
                              ? "border-[#202321] bg-[#FAF8F5] shadow-2xs ring-1 ring-[#202321]"
                              : "border-[#EAE4DC] hover:border-slate-400 bg-white"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5 mb-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="font-bold text-[#202321] truncate">
                                {addr.recipientName}
                              </span>
                              <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#EDF3FF] text-[#1E2251]">
                                {typeLabel}
                              </span>
                            </div>
                            {addr.isDefault && (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#FFC93C]/40 text-[#1E2251] shrink-0">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-medium text-slate-700 mb-0.5">
                            +91 {addr.mobileNumber || addr.phone}
                          </p>
                          <p className="text-slate-600 line-clamp-2">
                            {addr.line1}
                            {addr.line2 ? `, ${addr.line2}` : ""}
                          </p>
                          <p className="text-slate-500 font-mono text-[11px] mt-0.5">
                            {addr.city}, {addr.state} - {addr.pincode}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-4 text-xs pt-1">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Street Address / Flat / Building *
                  </label>
                  <input
                    type="text"
                    name="line1"
                    required
                    value={formData.line1}
                    onChange={handleInputChange}
                    placeholder="Flat 4B, Emerald Heights, TTK Road"
                    className="w-full bg-[#FAF8F5] border border-[#EAE4DC] rounded-xl p-2.5 text-xs text-[#202321] outline-none focus:border-[#B38B45]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Landmark / Locality (Optional)
                  </label>
                  <input
                    type="text"
                    name="line2"
                    value={formData.line2}
                    onChange={handleInputChange}
                    placeholder="Near Alwarpet Signal"
                    className="w-full bg-[#FAF8F5] border border-[#EAE4DC] rounded-xl p-2.5 text-xs text-[#202321] outline-none focus:border-[#B38B45]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      City *
                    </label>
                    <input
                      type="text"
                      name="city"
                      required
                      value={formData.city}
                      onChange={handleInputChange}
                      placeholder="Chennai"
                      className="w-full bg-[#FAF8F5] border border-[#EAE4DC] rounded-xl p-2.5 text-xs text-[#202321] outline-none focus:border-[#B38B45]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      State *
                    </label>
                    <select
                      name="state"
                      value={formData.state}
                      onChange={handleInputChange}
                      className="w-full bg-[#FAF8F5] border border-[#EAE4DC] rounded-xl p-2.5 text-xs text-[#202321] outline-none focus:border-[#B38B45]"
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
                    <label className="block text-slate-700 font-semibold mb-1">
                      PIN Code *
                    </label>
                    <input
                      type="text"
                      name="pincode"
                      maxLength={6}
                      required
                      value={formData.pincode}
                      onChange={handleInputChange}
                      placeholder="600018"
                      className="w-full bg-[#FAF8F5] border border-[#EAE4DC] rounded-xl p-2.5 text-xs font-mono text-[#202321] outline-none focus:border-[#B38B45]"
                    />
                  </div>
                </div>

                {/* Live Pincode Serviceability Indicator */}
                {pincodeStatus && (
                  <div
                    className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 transition-all ${
                      pincodeStatus.isServiceable
                        ? "bg-emerald-50/70 border-emerald-200 text-emerald-900"
                        : "bg-amber-50/70 border-amber-200 text-amber-900"
                    }`}
                  >
                    {pincodeStatus.isServiceable ? (
                      <Truck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-0.5 leading-snug">
                      <p className="font-bold">{pincodeStatus.message}</p>
                      {pincodeStatus.isServiceable && (
                        <p className="text-[11px] text-emerald-800">
                          Estimated Delivery: <strong>{pincodeStatus.estimatedDays}</strong> ({pincodeStatus.deliveryDateRange}) •{" "}
                          Shipping: <strong>{pincodeStatus.shippingFee === 0 ? "FREE" : `₹${pincodeStatus.shippingFee}`}</strong>
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {!selectedAddressId && (
                  <div className="pt-1 flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="saveToAccount"
                      checked={saveToAccount}
                      onChange={(e) => setSaveToAccount(e.target.checked)}
                      className="w-4 h-4 rounded text-[#202321] focus:ring-[#B38B45] border-[#EAE4DC]"
                    />
                    <label htmlFor="saveToAccount" className="text-xs text-slate-700 select-none cursor-pointer">
                      Save this delivery address to my account for faster checkout next time
                    </label>
                  </div>
                )}

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Special Delivery Notes (Optional)
                  </label>
                  <textarea
                    name="notes"
                    rows={2}
                    value={formData.notes}
                    onChange={handleInputChange}
                    placeholder="e.g. Please call before delivery / Leave package with security desk"
                    className="w-full bg-[#FAF8F5] border border-[#EAE4DC] rounded-xl p-2.5 text-xs text-[#202321] outline-none focus:border-[#B38B45]"
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Shipping / Delivery Option */}
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#EAE4DC] shadow-2xs space-y-3">
              <h2 className="font-heading text-base sm:text-lg font-bold text-[#202321] flex items-center gap-2 border-b border-[#EAE4DC] pb-3">
                <span className="w-5 h-5 rounded-full bg-[#202321] text-white text-[11px] flex items-center justify-center font-bold">
                  3
                </span>
                <span>Delivery Method</span>
              </h2>

              <div className="p-3.5 rounded-xl border border-[#202321] bg-[#FAF8F5] flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-white border border-[#EAE4DC] flex items-center justify-center text-[#202321]">
                    <Truck className="w-4 h-4 text-[#B38B45]" />
                  </div>
                  <div>
                    <span className="font-bold text-[#202321] block">
                      Standard Pan-India Courier Delivery
                    </span>
                    <span className="text-slate-500 text-[11px]">
                      Dispatched within 24–48 hours via Bluedart, Delhivery, or India Post
                    </span>
                  </div>
                </div>
                <span className="font-bold text-emerald-700">
                  {shippingFee === 0 ? "FREE" : formatCurrency(shippingFee)}
                </span>
              </div>
            </div>

            {/* Section 4: Payment Method */}
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#EAE4DC] shadow-2xs space-y-4">
              <h2 className="font-heading text-base sm:text-lg font-bold text-[#202321] flex items-center gap-2 border-b border-[#EAE4DC] pb-3">
                <span className="w-5 h-5 rounded-full bg-[#202321] text-white text-[11px] flex items-center justify-center font-bold">
                  4
                </span>
                <span>Payment Method</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("UPI")}
                  className={`p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                    paymentMethod === "UPI"
                      ? "border-[#202321] bg-[#FAF8F5] ring-1 ring-[#202321]"
                      : "border-[#EAE4DC] bg-white hover:border-slate-400"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-bold text-xs text-[#202321]">UPI / QR</span>
                    <CreditCard className="w-4 h-4 text-[#B38B45]" />
                  </div>
                  <p className="text-[10px] text-slate-500">GPay, PhonePe, Paytm, BHIM</p>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("CARD")}
                  className={`p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                    paymentMethod === "CARD"
                      ? "border-[#202321] bg-[#FAF8F5] ring-1 ring-[#202321]"
                      : "border-[#EAE4DC] bg-white hover:border-slate-400"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-bold text-xs text-[#202321]">Cards &amp; Netbanking</span>
                    <Lock className="w-4 h-4 text-[#B38B45]" />
                  </div>
                  <p className="text-[10px] text-slate-500">All major Debit &amp; Credit Cards</p>
                </button>
              </div>

              {/* Section 5: Gift Options */}
              <div className="pt-3 border-t border-[#EAE4DC] space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    id="giftWrap"
                    checked={giftWrap}
                    onChange={(e) => setGiftWrap(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded text-[#202321] focus:ring-[#B38B45] border-[#EAE4DC]"
                  />
                  <label htmlFor="giftWrap" className="text-xs text-slate-700 select-none cursor-pointer font-medium">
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

              {/* Section 6: WhatsApp Consent Options (Both unchecked by default) */}
              <div className="pt-3 border-t border-[#EAE4DC] space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    id="whatsappConsent"
                    checked={whatsappConsent}
                    onChange={(e) => setWhatsappConsent(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded text-[#202321] focus:ring-[#B38B45] border-[#EAE4DC]"
                  />
                  <label
                    htmlFor="whatsappConsent"
                    className="text-xs text-slate-600 select-none cursor-pointer leading-tight"
                  >
                    Send order confirmation and tracking updates to my WhatsApp number.
                  </label>
                </div>
                <div className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    id="marketingConsent"
                    checked={marketingConsent}
                    onChange={(e) => setMarketingConsent(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded text-[#202321] focus:ring-[#B38B45] border-[#EAE4DC]"
                  />
                  <label
                    htmlFor="marketingConsent"
                    className="text-xs text-slate-600 select-none cursor-pointer leading-tight"
                  >
                    Receive exclusive festive offers, new toy drops, and an invite to the Toyque VIP Community.
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Right Sticky Order Summary (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white p-6 rounded-2xl border border-[#EAE4DC] shadow-2xs space-y-4 sticky top-24">
              <h2 className="font-heading text-lg font-bold text-[#202321] border-b border-[#EAE4DC] pb-3">
                Order Review ({items.length} {items.length === 1 ? "creation" : "creations"})
              </h2>

              {/* Items List Preview */}
              <div className="divide-y divide-[#EAE4DC] max-h-56 overflow-y-auto pr-1 space-y-2.5">
                {items.map((item) => (
                  <div key={item.id} className="pt-2.5 first:pt-0 flex gap-3 items-center">
                    <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-[#FAF8F5] border border-[#EAE4DC] shrink-0 p-1">
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        className="object-contain"
                        sizes="48px"
                      />
                    </div>
                    <div className="flex-1 min-w-0 text-xs">
                      <p className="font-medium text-[#202321] truncate">{item.name}</p>
                      <p className="text-slate-400 text-[11px]">
                        Qty: {item.quantity} {item.size && item.size !== "Standard" && `• ${item.size}`}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-[#202321] font-mono">
                      {formatCurrency(getEffectiveUnitPrice(item.price, item.salePrice) * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Coupon Code Input */}
              <div className="pt-3 border-t border-[#EAE4DC] space-y-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Promo / Coupon code"
                    className="flex-1 bg-[#FAF8F5] border border-[#EAE4DC] rounded-lg px-3 py-2 text-xs font-mono uppercase text-[#202321] outline-none focus:border-[#B38B45]"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    disabled={couponLoading || !couponInput.trim()}
                    className="px-3.5 py-2 rounded-lg bg-[#202321] text-white text-[11px] font-semibold uppercase tracking-wider hover:bg-black disabled:opacity-50"
                  >
                    {couponLoading ? "..." : "Apply"}
                  </button>
                </div>
                {appliedCoupon && (
                  <div className="flex items-center justify-between text-[11px] bg-emerald-50 border border-emerald-200 text-emerald-800 px-2.5 py-1.5 rounded-lg">
                    <span>
                      <strong>{appliedCoupon.code}</strong> applied (-{formatCurrency(appliedCoupon.discountAmount)})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponInput("");
                      }}
                      className="underline text-[10px]"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              {/* Price Breakdown */}
              <div className="pt-3 border-t border-[#EAE4DC] space-y-2 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Items Subtotal</span>
                  <span className="font-mono text-[#202321]">{formatCurrency(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Coupon Discount ({appliedCoupon?.code})</span>
                    <span className="font-mono">-{formatCurrency(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Pan-India Courier Shipping</span>
                  <span className="font-bold text-emerald-700">
                    {shippingFee === 0 ? "FREE" : formatCurrency(shippingFee)}
                  </span>
                </div>
                {giftWrap && (
                  <div className="flex justify-between">
                    <span>Gift Wrapping &amp; Personal Note</span>
                    <span className="font-mono text-[#202321]">{formatCurrency(giftWrapFee)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-500">
                  <span>Applicable Taxes (GST)</span>
                  <span>As per product</span>
                </div>
                <div className="flex justify-between text-base font-heading font-bold text-[#202321] pt-3 border-t border-[#EAE4DC]">
                  <span>Total Payable</span>
                  <span className="text-[#202321] font-mono">{formatCurrency(total)}</span>
                </div>
              </div>

              {/* Submit Button with Duplicate Prevention */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 px-6 bg-[#202321] text-white text-xs font-bold tracking-widest uppercase rounded-xl shadow-sm hover:bg-black transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 group"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#C6A66B]" />
                    <span>Securing Order...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5 text-[#C6A66B]" />
                    <span>Place Order ({formatCurrency(total)})</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </>
                )}
              </button>

              {/* Security and Guarantees */}
              <div className="pt-3 border-t border-[#EAE4DC] space-y-2 text-[11px] text-slate-500">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>256-Bit SSL Encrypted &amp; Authorized Gateway</span>
                </div>
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Doorstep delivery across all Indian PIN codes</span>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>

      <AddressFormModal
        isOpen={isAddressModalOpen}
        onClose={() => setIsAddressModalOpen(false)}
        defaultIsDefault={savedAddresses.length === 0}
        onSave={async (payload: AddressFormPayload) => {
          const res = await createSavedAddressAction(payload);
          if (res.success && res.address) {
            const created = res.address as SavedAddressRecord;
            toast.success("New delivery address saved and selected!");
            setSavedAddresses((prev) => [
              created,
              ...prev.map((a) => (created.isDefault ? { ...a, isDefault: false } : a)),
            ]);
            selectSavedAddress(created);
            return { success: true };
          }
          return { success: false, error: res.error || "Failed to save address." };
        }}
      />
    </div>
  );
}
