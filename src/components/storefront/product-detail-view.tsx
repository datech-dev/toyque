"use client";

import { useState, useTransition, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart,
  ShoppingBag,
  Plus,
  Minus,
  Check,
  ArrowRight,
  MapPin,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useCart } from "@/context/cart-context";
import { useWishlist } from "@/context/wishlist-context";
import { toast } from "sonner";
import { ProductCard } from "./product-card";
import { WhatsAppIcon } from "@/components/shared/icons";
import { checkPincodeServiceability, PincodeCheckResult } from "@/actions/delivery.actions";

interface VariantItem {
  id: string;
  sku: string;
  name: string;
  color?: string | null;
  size?: string | null;
  packCount?: number | null;
  price: number;
  stock: number;
}

interface ProductDetailViewProps {
  product: {
    id: string;
    sku: string;
    name: string;
    description?: string | null;
    price: number;
    salePrice?: number | null;
    availableQuantity: number;
    gstRate?: number | null;
    gstIncluded?: boolean;
    category?: { name: string; slug: string } | null;
    material?: string | null;
    dimensions?: string | null;
    targetAgeGroup?: string | null;
    primaryImage?: string | null;
    images?: Array<{ url: string; altText?: string | null }>;
    variants: VariantItem[];
  };
  relatedProducts: any[];
  whatsappPhone?: string;
  shippingRules?: {
    freeThreshold: number;
    standardCharge: number;
    codEnabled: boolean;
  };
}

export function ProductDetailView({
  product,
  relatedProducts,
  whatsappPhone = "917338877619",
  shippingRules = { freeThreshold: 999, standardCharge: 70, codEnabled: false },
}: ProductDetailViewProps) {
  const router = useRouter();
  const { addItem, openCart, closeCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();

  // Images resolution
  const rawImages = (product.images || [])
    .map((i) => i?.url || "")
    .filter((url) => Boolean(url && url.trim() !== ""));

  const images =
    rawImages.length > 0
      ? rawImages
      : [product.primaryImage || "/products/catalog/placeholder.webp"];

  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // Active Variant Selection
  const initialVariant =
    product.variants.find((v) => v.stock > 0) || product.variants[0];
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    initialVariant?.id || ""
  );
  const [quantity, setQuantity] = useState(1);

  // Active Tab State
  const [activeTab, setActiveTab] = useState<
    "desc" | "specs" | "shipping" | "returns"
  >("desc");

  // Pincode Serviceability State
  const [pincodeInput, setPincodeInput] = useState("");
  const [pincodeResult, setPincodeResult] = useState<PincodeCheckResult | null>(
    null
  );
  const [isCheckingPincode, startPincodeTransition] = useTransition();

  // Selected Variant details
  const currentVariant = useMemo(() => {
    return (
      product.variants.find((v) => v.id === selectedVariantId) || initialVariant
    );
  }, [selectedVariantId, product.variants, initialVariant]);

  const currentPrice = currentVariant ? currentVariant.price : product.price;
  const currentMrp = product.salePrice;
  const currentStock = currentVariant
    ? currentVariant.stock
    : product.availableQuantity;
  const currentSku = currentVariant?.sku || product.sku;

  const isFavorited = isInWishlist(product.id);
  const isOutOfStock = currentStock <= 0;
  const isLowStock = currentStock > 0 && currentStock <= 3;

  const handlePrevImage = () => {
    setActiveImageIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNextImage = () => {
    setActiveImageIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const handleCheckPincode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pincodeInput.trim()) {
      toast.error("Please enter a 6-digit postal code.");
      return;
    }
    startPincodeTransition(async () => {
      const result = await checkPincodeServiceability(
        pincodeInput,
        currentPrice * quantity
      );
      setPincodeResult(result);
      if (result.isServiceable) {
        toast.success(result.message);
      } else {
        toast.error(result.message);
      }
    });
  };

  const handleAddToCart = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    if (isOutOfStock) {
      toast.error("This creation is currently out of stock.");
      return;
    }

    addItem({
      productId: product.id,
      sku: currentSku,
      name: product.name,
      price: currentPrice,
      salePrice: currentMrp,
      image: images[activeImageIndex] || images[0],
      size: currentVariant?.size || undefined,
      color: currentVariant?.color || undefined,
      quantity,
      availableStock: currentStock,
    });

    openCart();
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    addItem(
      {
        productId: product.id,
        sku: currentSku,
        name: product.name,
        price: currentPrice,
        salePrice: currentMrp,
        image: images[activeImageIndex] || images[0],
        size: currentVariant?.size || undefined,
        color: currentVariant?.color || undefined,
        quantity,
        availableStock: currentStock,
      },
      { openDrawer: false }
    );
    closeCart();
    router.push("/checkout");
  };

  const handleWishlistToggle = () => {
    toggleWishlist({
      productId: product.id,
      name: product.name,
      sku: currentSku,
      price: currentPrice,
      salePrice: currentMrp,
      image: images[0],
    });
  };

  // WhatsApp Enquiry Link (retains product SKU for backend concierge lookup)
  const buildWhatsAppOrderUrl = () => {
    const variantLabel =
      currentVariant?.color ||
      currentVariant?.size ||
      currentVariant?.name ||
      "Standard";
    const totalPrice = currentPrice * quantity;
    const pageUrl =
      typeof window !== "undefined"
        ? window.location.href
        : `https://toyque.com/product/${product.id}`;

    const textLines = [
      "✨ *Toyque Order Enquiry*",
      "",
      `Hello! I would like to order:`,
      `• *Product*: ${product.name}`,
      `• *Option*: ${variantLabel}`,
      `• *SKU*: ${currentSku}`,
      `• *Quantity*: ${quantity}`,
      `• *Price*: ₹${currentPrice} × ${quantity} = ₹${totalPrice}`,
      `• *Link*: ${pageUrl}`,
      "",
      "Please confirm availability and share payment details. Thank you!",
    ];

    const encoded = encodeURIComponent(textLines.join("\n"));
    const cleanPhone = (whatsappPhone || "918220431210").replace(/\D/g, "");
    return `https://wa.me/${cleanPhone}?text=${encoded}`;
  };

  return (
    <div className="bg-white min-h-screen py-5 sm:py-8 pb-28 lg:pb-16 border-b border-[#e2e5f0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Compact Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-[11px] text-slate-500 mb-5 flex-wrap">
          <Link href="/" className="hover:text-[#202321] transition-colors">
            Home
          </Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-[#202321] transition-colors">
            Shop
          </Link>
          {product.category && (
            <>
              <span>/</span>
              <Link
                href={`/shop?category=${product.category.slug}`}
                className="hover:text-[#202321] transition-colors"
              >
                {product.category.name}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="text-[#202321] font-medium truncate max-w-[220px] sm:max-w-sm">
            {product.name}
          </span>
        </nav>

        {/* Main Grid: Gallery Left, Interactive Buy Box Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* LEFT: Gallery */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col-reverse sm:flex-row gap-3.5 items-start lg:sticky lg:top-24"
          >
            {/* Thumbnail Strip */}
            {images.length > 1 && (
              <div className="flex sm:flex-col gap-2.5 overflow-x-auto sm:overflow-y-auto max-h-[500px] scrollbar-hide py-1 sm:py-0 w-full sm:w-[76px] shrink-0">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative w-16 h-16 sm:w-[76px] sm:h-[76px] rounded-xl overflow-hidden bg-white border-2 transition-all shrink-0 p-1 cursor-pointer ${
                      activeImageIndex === idx
                        ? "border-[#460329] shadow-xs scale-[1.02]"
                        : "border-[#EAE4DC] opacity-70 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={img}
                      alt={`${product.name} view ${idx + 1}`}
                      fill
                      className="object-contain p-1"
                      sizes="76px"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Main Showcase Frame */}
            <div className="group relative flex-1 aspect-square w-full rounded-3xl overflow-hidden bg-white border border-[#EAE4DC] shadow-xs p-4 sm:p-6 flex items-center justify-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={images[activeImageIndex] || images[0]}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.02 }}
                  transition={{ duration: 0.25 }}
                  className="relative w-full h-full"
                >
                  <Image
                    src={images[activeImageIndex] || images[0]}
                    alt={product.name}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-contain p-2 transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                </motion.div>
              </AnimatePresence>

              {/* Actionable Low/Out Stock Badge Only */}
              {(isOutOfStock || isLowStock) && (
                <div className="absolute top-3.5 left-3.5 z-10 pointer-events-none">
                  {isOutOfStock ? (
                    <span className="bg-slate-800 text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-xs">
                      Sold Out
                    </span>
                  ) : (
                    <span className="bg-amber-600 text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-xs">
                      Only {currentStock} left
                    </span>
                  )}
                </div>
              )}

              {/* Wishlist Heart */}
              <motion.button
                whileTap={{ scale: 0.85 }}
                type="button"
                onClick={handleWishlistToggle}
                className={`absolute top-3.5 right-3.5 p-2.5 rounded-full backdrop-blur-md transition-all shadow-xs z-10 cursor-pointer ${
                  isFavorited
                    ? "bg-[#1e2251] text-white"
                    : "bg-white/95 text-[#202321] border border-[#EAE4DC] hover:text-[#460329]"
                }`}
                aria-label="Save to Wishlist"
              >
                <Heart className={`w-4 h-4 ${isFavorited ? "fill-current" : ""}`} />
              </motion.button>

              {/* Quick Arrow Switchers when multiple images */}
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrevImage}
                    aria-label="Previous image"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 border border-[#EAE4DC] text-[#202321] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-white cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextImage}
                    aria-label="Next image"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 border border-[#EAE4DC] text-[#202321] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-white cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </motion.div>

          {/* RIGHT: Clean Customer Buy Box */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 space-y-5"
          >
            {/* Category + Stock Pill (No SKU!) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Link
                  href={
                    product.category
                      ? `/shop?category=${product.category.slug}`
                      : "/shop"
                  }
                  className="text-xs font-bold uppercase tracking-[0.14em] text-[#8b3e55] hover:underline"
                >
                  {product.category?.name || "Toyque"}
                </Link>

                {!isOutOfStock ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    In Stock &middot; Ready to Ship
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold">
                    Currently Out of Stock
                  </span>
                )}
              </div>

              <h1
                className="text-2xl sm:text-3xl lg:text-[34px] font-normal text-[#2c1620] leading-tight"
                style={{ fontFamily: "var(--serif)" }}
              >
                {product.name}
              </h1>

              {/* Pricing Row */}
              <div className="pt-1 flex items-baseline gap-2.5 flex-wrap">
                <span className="text-2xl sm:text-3xl font-bold text-[#202321]">
                  {formatCurrency(currentPrice)}
                </span>
                {currentMrp && currentMrp > currentPrice && (
                  <>
                    <span className="text-base text-slate-400 line-through">
                      {formatCurrency(currentMrp)}
                    </span>
                    <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      Save {Math.round(((currentMrp - currentPrice) / currentMrp) * 100)}%
                    </span>
                  </>
                )}
                <span className="text-xs text-slate-500">
                  {product.gstIncluded
                    ? product.gstRate
                      ? `Inclusive of ${product.gstRate}% GST`
                      : "Inclusive of all taxes"
                    : product.gstRate
                      ? `GST (${product.gstRate}%) extra`
                      : "GST extra"}
                </span>
              </div>
            </div>

            {/* Clean Material / Dimensions / Age Highlights */}
            {(product.material || product.dimensions || product.targetAgeGroup) && (
              <div className="flex flex-wrap gap-2">
                {product.material && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#EAE4DC] text-xs text-slate-600">
                    <Sparkles className="w-3.5 h-3.5 text-[#B38B45]" />
                    <span>{product.material}</span>
                  </span>
                )}
                {product.dimensions && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#EAE4DC] text-xs text-slate-600">
                    <span className="font-semibold text-[#202321]">Size:</span>
                    <span>{product.dimensions}</span>
                  </span>
                )}
                {product.targetAgeGroup && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#EAE4DC] text-xs text-slate-600">
                    <span className="font-semibold text-[#202321]">Age:</span>
                    <span>{product.targetAgeGroup}</span>
                  </span>
                )}
              </div>
            )}

            {/* Structured Variant Selector */}
            {product.variants.length > 1 && (
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold uppercase tracking-wider text-[#202321]">
                    Choose Option
                  </span>
                  <span className="text-[#8b3e55] font-semibold">
                    {currentVariant?.name}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {product.variants.map((v) => {
                    const isSelected = v.id === selectedVariantId;
                    const isOut = v.stock <= 0;

                    return (
                      <motion.button
                        key={v.id}
                        whileTap={isOut ? undefined : { scale: 0.96 }}
                        type="button"
                        onClick={() => setSelectedVariantId(v.id)}
                        disabled={isOut}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all flex items-center gap-2 cursor-pointer ${
                          isSelected
                            ? "border-[#1e2251] bg-[#1e2251] text-white shadow-xs"
                            : isOut
                            ? "border-slate-200 bg-slate-50 text-slate-400 opacity-50 cursor-not-allowed line-through"
                            : "border-[#EAE4DC] bg-white text-[#202321] hover:border-[#8b3e55]"
                        }`}
                      >
                        <span>{v.name}</span>
                        {v.price !== product.price && (
                          <span
                            className={`text-[11px] ${
                              isSelected ? "text-rose-100" : "text-slate-500"
                            }`}
                          >
                            ({formatCurrency(v.price)})
                          </span>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Primary Purchase Box (forkids6.in Style) */}
            <div className="bg-white rounded-[14px] border border-[#e2e5f0] p-5 shadow-2xs space-y-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold text-[#1e2251] fk-font-heading">
                  Select Quantity
                </span>
                {currentStock > 0 && currentStock <= 8 ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[3px] bg-[#e8473d]/[0.07] border border-[#e8473d]/10 text-[#e8473d] text-[11px] font-extrabold uppercase">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#e8473d]" />
                    <span>LOW STOCK! ONLY {currentStock} LEFT</span>
                  </span>
                ) : (
                  <span className="text-[#4a4f78] font-semibold">
                    {currentStock > 0 ? `${currentStock} available` : "Sold out"}
                  </span>
                )}
              </div>

              <div className="flex items-stretch gap-3">
                {/* Inline Stepper */}
                <div className="flex items-center border border-[#e2e5f0] rounded-[12px] bg-[#f8f9fc] shrink-0">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1 || isOutOfStock}
                    className="px-3.5 py-3.5 text-[#1e2251] hover:bg-[#edf3ff] rounded-l-[12px] disabled:opacity-30 transition-colors cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-3.5 text-sm font-extrabold text-[#1e2251] min-w-[2.25rem] text-center">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) =>
                        Math.min(Math.min(currentStock, 10), q + 1)
                      )
                    }
                    disabled={quantity >= currentStock || isOutOfStock}
                    className="px-3.5 py-3.5 text-[#1e2251] hover:bg-[#edf3ff] rounded-r-[12px] disabled:opacity-30 transition-colors cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Primary Yellow Add to Cart CTA */}
                <motion.button
                  whileHover={isOutOfStock ? undefined : { y: -1 }}
                  whileTap={isOutOfStock ? undefined : { scale: 0.98 }}
                  type="button"
                  onClick={handleAddToCart}
                  disabled={isOutOfStock}
                  className="flex-1 h-14 px-6 bg-[#ffc93c] hover:bg-[#f5b400] text-[#1e2251] text-sm sm:text-base font-extrabold rounded-[14px] shadow-xs transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer fk-font-heading"
                >
                  <ShoppingBag className="w-4 h-4 stroke-[2.5]" />
                  <span>{isOutOfStock ? "Sold Out" : "Add to cart"}</span>
                </motion.button>
              </div>

              {/* Full-width Navy Buy It Now + WhatsApp */}
              <div className="space-y-2.5 pt-1">
                {!isOutOfStock && (
                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    onClick={handleBuyNow}
                    className="w-full py-3.5 px-5 bg-[#1e2251] hover:bg-[#2a306e] text-white text-sm font-extrabold rounded-[12px] transition-colors flex items-center justify-center gap-2 cursor-pointer fk-font-heading"
                  >
                    <span>Buy it now</span>
                    <ArrowRight className="w-4 h-4" />
                  </motion.button>
                )}

                <motion.a
                  whileTap={{ scale: 0.98 }}
                  href={buildWhatsAppOrderUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 border border-[#25D366]/40 bg-[#25D366]/10 hover:bg-[#25D366]/20 text-[#075E54] text-xs font-bold rounded-[12px] transition-colors flex items-center justify-center gap-2"
                >
                  <WhatsAppIcon className="w-4 h-4 text-[#1fa86a] shrink-0" />
                  <span>Ask about age suitability / Order on WhatsApp</span>
                </motion.a>
              </div>
            </div>

            {/* Pincode Delivery Checker */}
            <div className="p-4 bg-white rounded-2xl border border-[#EAE4DC] shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#202321] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#8b3e55]" />
                  Check Delivery Date
                </span>
                <span className="text-[11px] text-slate-500">
                  Free shipping over ₹{shippingRules.freeThreshold}
                </span>
              </div>

              <form onSubmit={handleCheckPincode} className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={pincodeInput}
                  onChange={(e) =>
                    setPincodeInput(e.target.value.replace(/\D/g, ""))
                  }
                  placeholder="Enter 6-digit Pincode"
                  className="flex-1 px-3 py-2 text-xs rounded-xl border border-[#EAE4DC] bg-[#FAF8F4] text-[#202321] placeholder:text-slate-400 outline-none focus:border-[#460329]"
                />
                <button
                  type="submit"
                  disabled={isCheckingPincode || pincodeInput.length !== 6}
                  className="px-4 py-2 bg-[#202321] hover:bg-black text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-40 cursor-pointer"
                >
                  {isCheckingPincode ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    "Check"
                  )}
                </button>
              </form>

              <AnimatePresence>
                {pincodeResult && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className={`p-3 rounded-xl border text-xs space-y-1 overflow-hidden ${
                      pincodeResult.isServiceable
                        ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                        : "bg-amber-50/70 border-amber-200 text-amber-950"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-semibold">
                      {pincodeResult.isServiceable ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      )}
                      <span>{pincodeResult.message}</span>
                    </div>
                    {pincodeResult.isServiceable && (
                      <p className="text-[11px] text-emerald-800">
                        Estimated delivery: <strong>{pincodeResult.estimatedDays}</strong>{" "}
                        ({pincodeResult.deliveryDateRange}) &middot; Shipping:{" "}
                        <strong>
                          {pincodeResult.shippingFee === 0
                            ? "FREE"
                            : `₹${pincodeResult.shippingFee}`}
                        </strong>
                      </p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Animated Info Tabs (Zero SKU Reference) */}
            <div className="pt-1 space-y-3">
              <div className="flex items-center border-b border-[#EAE4DC] gap-6 text-xs font-semibold overflow-x-auto scrollbar-hide">
                {(
                  [
                    { id: "desc", label: "Description" },
                    { id: "specs", label: "Details" },
                    { id: "shipping", label: "Shipping" },
                    { id: "returns", label: "Guarantee" },
                  ] as const
                ).map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`relative pb-2.5 transition-colors cursor-pointer whitespace-nowrap ${
                        isActive
                          ? "text-[#460329]"
                          : "text-slate-500 hover:text-[#202321]"
                      }`}
                    >
                      {tab.label}
                      {isActive && (
                        <motion.span
                          layoutId="pdpActiveTabLine"
                          transition={{ type: "spring", stiffness: 400, damping: 30 }}
                          className="absolute bottom-0 inset-x-0 h-0.5 bg-[#1e2251] rounded-full"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                  className="text-xs sm:text-[13px] text-slate-600 leading-relaxed min-h-[72px]"
                >
                  {activeTab === "desc" && (
                    <p>
                      {product.description ||
                        "Thoughtfully crafted with durable, gentle materials designed for everyday comfort and lasting quality."}
                    </p>
                  )}

                  {activeTab === "specs" && (
                    <div className="space-y-1.5 divide-y divide-slate-100">
                      <div className="flex justify-between py-1.5">
                        <span className="text-slate-400">Material</span>
                        <span className="font-medium text-slate-800">
                          {product.material || "Crafted Finish & Safe Materials"}
                        </span>
                      </div>
                      <div className="flex justify-between py-1.5">
                        <span className="text-slate-400">Dimensions</span>
                        <span className="font-medium text-slate-800">
                          {product.dimensions || "Standard Comfort Fit"}
                        </span>
                      </div>
                      {product.targetAgeGroup && (
                        <div className="flex justify-between py-1.5">
                          <span className="text-slate-400">Recommended Age</span>
                          <span className="font-medium text-slate-800">
                            {product.targetAgeGroup}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === "shipping" && (
                    <div className="space-y-2">
                      <p className="flex items-center gap-2">
                        <Truck className="w-3.5 h-3.5 text-[#8b3e55] shrink-0" />
                        <span>
                          Dispatched within <strong>24–48 hours</strong> with live tracking updates.
                        </span>
                      </p>
                      <p>
                        Complimentary Free Shipping on all orders over{" "}
                        <strong>₹{shippingRules.freeThreshold}</strong> across India (2–3 days South India, 4–7 days Pan-India).
                      </p>
                    </div>
                  )}

                  {activeTab === "returns" && (
                    <div className="space-y-2">
                      <p className="flex items-center gap-2">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#8b3e55] shrink-0" />
                        <span>
                          <strong>7-Day Easy Replacement</strong> for any transit damage or defect.
                        </span>
                      </p>
                      <p>
                        Every item is hand-inspected prior to packing to guarantee smooth edges and finish.
                      </p>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <div className="mt-14 pt-8 border-t border-[#EAE4DC]">
            <div className="flex items-center justify-between mb-5">
              <div>
                <span className="text-[11px] uppercase tracking-[0.2em] text-[#8b3e55] font-bold block mb-0.5">
                  You May Also Like
                </span>
                <h2
                  className="text-2xl font-normal text-[#2c1620]"
                  style={{ fontFamily: "var(--serif)" }}
                >
                  Similar favourites
                </h2>
              </div>
              <Link
                href={
                  product.category
                    ? `/shop?category=${product.category.slug}`
                    : "/shop"
                }
                className="text-xs font-semibold text-[#460329] hover:underline flex items-center gap-1"
              >
                <span>
                  {product.category
                    ? `View All ${product.category.name}`
                    : "View All"}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-5">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Compact Sticky Mobile Purchase Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-[#e2e5f0] px-4 py-2.5 z-30 shadow-2xl flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-[#1e2251] truncate">
            {product.name}
          </p>
          <p className="text-sm font-extrabold text-[#1e2251] fk-font-heading">
            {formatCurrency(currentPrice)}
          </p>
        </div>
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={isOutOfStock}
          className="bg-[#ffc93c] hover:bg-[#f5b400] text-[#1e2251] px-5 py-2.5 rounded-[12px] text-xs font-extrabold disabled:opacity-40 flex items-center gap-1.5 shadow-sm shrink-0 fk-font-heading"
        >
          <ShoppingBag className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>{isOutOfStock ? "Sold Out" : "Add to cart"}</span>
        </button>
      </div>
    </div>
  );
}
