"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, ShoppingBag, Truck, RotateCcw, Ruler, ShieldCheck, Plus, Minus, Check, ArrowRight } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useCart } from "@/context/cart-context";
import { useWishlist } from "@/context/wishlist-context";
import { toast } from "sonner";
import { ProductCard } from "./product-card";

interface ProductDetailViewProps {
  product: any;
  relatedProducts: any[];
}

export function ProductDetailView({ product, relatedProducts }: ProductDetailViewProps) {
  const router = useRouter();
  const { addItem, openCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();

  // Images
  const images = product.images?.length > 0
    ? product.images.map((i: any) => i.url)
    : [product.primaryImage || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=1000&q=85"];

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>(product.sizeOptions?.[0] || "");
  const [selectedColor, setSelectedColor] = useState<string>(product.color || "");
  const [quantity, setQuantity] = useState(1);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomPosition, setZoomPosition] = useState({ x: 0, y: 0 });

  const isFavorited = isInWishlist(product.id);
  const maxStock = product.availableQuantity || 0;
  const isOutOfStock = maxStock <= 0;
  const isLowStock = maxStock > 0 && maxStock <= 3;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setZoomPosition({ x, y });
  };

  const handleAddToCart = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    if (isOutOfStock) {
      toast.error("This creation is currently out of stock.");
      return;
    }

    if (product.sizeOptions && product.sizeOptions.length > 0 && !selectedSize) {
      toast.error("Please select a size.");
      return;
    }

    addItem({
      productId: product.id,
      sku: product.sku,
      name: product.name,
      price: product.price,
      salePrice: product.salePrice,
      image: images[activeImageIndex] || images[0],
      size: selectedSize || undefined,
      color: selectedColor || undefined,
      quantity,
      availableStock: maxStock,
    });
  };

  const handleBuyNow = () => {
    handleAddToCart();
    router.push("/checkout");
  };

  const handleWishlistToggle = () => {
    toggleWishlist({
      productId: product.id,
      name: product.name,
      sku: product.sku,
      price: product.price,
      salePrice: product.salePrice,
      image: images[0],
    });
  };

  return (
    <div className="bg-[#F5F0E8] py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main Grid: Gallery on left, Details on right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14">
          {/* Left Gallery (7 cols on desktop) */}
          <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-4">
            {/* Thumbnail Strip */}
            {images.length > 1 && (
              <div className="flex sm:flex-col gap-3 overflow-x-auto sm:overflow-y-auto max-h-[620px] scrollbar-hide py-1 sm:py-0 flex-shrink-0">
                {images.map((img: string, idx: number) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative w-16 h-20 sm:w-20 sm:h-24 rounded overflow-hidden border-2 transition-all flex-shrink-0 ${
                      activeImageIndex === idx ? "border-[#713D45] shadow-md" : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={img}
                      alt={`${product.name} view ${idx + 1}`}
                      fill
                      className="object-cover"
                      sizes="80px"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Main Interactive Zoom Image */}
            <div
              className="relative flex-1 aspect-[3/4] max-h-[650px] rounded-lg overflow-hidden bg-[#E9DFD1] shadow-lg cursor-crosshair"
              onMouseEnter={() => setIsZoomed(true)}
              onMouseLeave={() => setIsZoomed(false)}
              onMouseMove={handleMouseMove}
            >
              <Image
                src={images[activeImageIndex]}
                alt={product.name}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 55vw"
                className={`object-cover object-top transition-transform duration-300 ${
                  isZoomed ? "scale-150" : "scale-100"
                }`}
                style={
                  isZoomed
                    ? {
                        transformOrigin: `${zoomPosition.x}% ${zoomPosition.y}%`,
                      }
                    : undefined
                }
              />

              {/* Badges */}
              <div className="absolute top-4 left-4 flex flex-col gap-2 pointer-events-none">
                {product.isCustomizable && (
                  <span className="bg-[#352A24]/90 text-white text-[10px] uppercase tracking-widest px-2.5 py-1 rounded font-sans">
                    Custom Made
                  </span>
                )}
                {isOutOfStock ? (
                  <span className="bg-[#806C59] text-white text-[10px] uppercase tracking-widest px-2.5 py-1 rounded font-sans">
                    Out of Stock
                  </span>
                ) : isLowStock ? (
                  <span className="bg-[#713D45] text-white text-[10px] uppercase tracking-widest px-2.5 py-1 rounded font-sans">
                    Only {maxStock} left in atelier
                  </span>
                ) : (
                  <span className="bg-emerald-800 text-white text-[10px] uppercase tracking-widest px-2.5 py-1 rounded font-sans">
                    In Stock
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right Product Buy Box (5 cols) */}
          <div className="lg:col-span-5 space-y-6 flex flex-col justify-between">
            <div className="space-y-4">
              {/* Category & Collection */}
              <div className="flex items-center justify-between text-xs text-[#806C59] uppercase tracking-wider">
                <span>{product.category?.name || "Haute Couture"}</span>
                <span>SKU: {product.sku}</span>
              </div>

              {/* Title */}
              <h1 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-normal text-[#352A24] leading-tight">
                {product.name}
              </h1>

              {/* Price */}
              <div className="flex items-baseline gap-3 pt-1">
                {product.salePrice ? (
                  <>
                    <span className="font-heading text-2xl sm:text-3xl font-semibold text-[#713D45]">
                      {formatCurrency(product.salePrice)}
                    </span>
                    <span className="text-base text-[#806C59] line-through">
                      {formatCurrency(product.price)}
                    </span>
                    <span className="text-xs bg-[#713D45]/10 text-[#713D45] px-2 py-0.5 rounded font-medium">
                      Special Atelier Offer
                    </span>
                  </>
                ) : (
                  <span className="font-heading text-2xl sm:text-3xl font-semibold text-[#352A24]">
                    {formatCurrency(product.price)}
                  </span>
                )}
                <span className="text-[11px] text-[#806C59] block">
                  (Inclusive of all applicable taxes)
                </span>
              </div>

              <div className="w-full h-px bg-[#927B6B]/20" />

              {/* Short Description */}
              {product.description && (
                <p className="text-sm text-[#806C59] font-light leading-relaxed">
                  {product.description}
                </p>
              )}

              {/* Fabric & Color Badges */}
              {(product.fabric || product.color) && (
                <div className="p-3 bg-[#E9DFD1]/50 rounded border border-[#927B6B]/20 space-y-1 text-xs">
                  {product.fabric && (
                    <div className="flex justify-between">
                      <span className="text-[#806C59]">Fabric Material:</span>
                      <span className="font-medium text-[#352A24]">{product.fabric}</span>
                    </div>
                  )}
                  {product.color && (
                    <div className="flex justify-between">
                      <span className="text-[#806C59]">Artisan Palette:</span>
                      <span className="font-medium text-[#352A24]">{product.color}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Size Selector */}
              {product.sizeOptions && product.sizeOptions.length > 0 && (
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#352A24] uppercase tracking-wider">
                      Select Size:
                    </span>
                    <button
                      onClick={() => setShowSizeGuide(true)}
                      className="text-[#713D45] hover:underline flex items-center gap-1"
                    >
                      <Ruler className="w-3.5 h-3.5" />
                      <span>Size Guide</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {product.sizeOptions.map((sz: string) => (
                      <button
                        key={sz}
                        onClick={() => setSelectedSize(sz)}
                        className={`min-w-[48px] h-10 px-3 rounded text-xs font-semibold tracking-wider uppercase border transition-all ${
                          selectedSize === sz
                            ? "bg-[#352A24] text-white border-[#352A24]"
                            : "bg-white text-[#352A24] border-[#927B6B]/30 hover:border-[#713D45]"
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quantity Selector & Stock Indicator */}
              <div className="space-y-2 pt-2">
                <span className="text-xs font-semibold text-[#352A24] uppercase tracking-wider block">
                  Quantity:
                </span>
                <div className="flex items-center gap-4">
                  <div className="flex items-center border border-[#927B6B]/40 rounded bg-white">
                    <button
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1 || isOutOfStock}
                      className="p-2 text-[#806C59] hover:text-[#352A24] disabled:opacity-40 transition-colors"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="px-4 text-sm font-semibold text-[#352A24]">
                      {quantity}
                    </span>
                    <button
                      onClick={() => setQuantity((q) => Math.min(maxStock, q + 1))}
                      disabled={quantity >= maxStock || isOutOfStock}
                      className="p-2 text-[#806C59] hover:text-[#352A24] disabled:opacity-40 transition-colors"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <span className="text-xs text-[#806C59]">
                    {maxStock > 0 ? `${maxStock} pieces available` : "Currently sold out"}
                  </span>
                </div>
              </div>

              {/* Action Buttons: Add to Cart, Buy Now, Wishlist */}
              <div className="pt-4 space-y-3">
                <div className="flex gap-3">
                  <button
                    onClick={handleAddToCart}
                    disabled={isOutOfStock}
                    className="flex-1 py-3.5 px-6 bg-[#352A24] text-[#F5F0E8] text-xs font-semibold tracking-[0.2em] uppercase rounded shadow hover:bg-[#713D45] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>{isOutOfStock ? "Sold Out" : "Add to Bag"}</span>
                  </button>

                  <button
                    onClick={handleWishlistToggle}
                    className={`p-3.5 rounded border transition-colors ${
                      isFavorited
                        ? "bg-[#713D45] text-white border-[#713D45]"
                        : "bg-white text-[#352A24] border-[#927B6B]/30 hover:border-[#713D45] hover:text-[#713D45]"
                    }`}
                    aria-label="Toggle wishlist"
                  >
                    <Heart className={`w-4 h-4 ${isFavorited ? "fill-current" : ""}`} />
                  </button>
                </div>

                {!isOutOfStock && (
                  <button
                    onClick={handleBuyNow}
                    className="w-full py-3.5 px-6 bg-[#713D45] text-white text-xs font-semibold tracking-[0.2em] uppercase rounded shadow-lg hover:bg-[#713D45]/90 transition-all flex items-center justify-center gap-2"
                  >
                    <span>Instant Checkout</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Policies & Assurances */}
              <div className="pt-6 border-t border-[#927B6B]/20 space-y-3 text-xs text-[#806C59]">
                <div className="flex items-center gap-2.5">
                  <Truck className="w-4 h-4 text-[#713D45] flex-shrink-0" />
                  <span>Complimentary Pan-India shipping on all designer orders.</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <RotateCcw className="w-4 h-4 text-[#713D45] flex-shrink-0" />
                  <span>Hassle-free 7-day alteration & fitting support at our Chennai studio.</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#713D45] flex-shrink-0" />
                  <span>100% authentic silk and certified handloom craftsmanship.</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Related Products Section */}
        {relatedProducts && relatedProducts.length > 0 && (
          <div className="mt-24 pt-12 border-t border-[#927B6B]/20">
            <div className="text-center max-w-xl mx-auto mb-10">
              <span className="text-xs uppercase tracking-[0.3em] text-[#806C59] font-medium font-sans block mb-1">
                You May Also Admire
              </span>
              <h3 className="font-heading text-2xl sm:text-3xl font-normal text-[#352A24]">
                Complementary Pieces
              </h3>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Sticky Mobile Add to Cart Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 bg-[#F5F0E8] border-t border-[#927B6B]/30 p-3 z-30 shadow-2xl flex items-center justify-between gap-3 safe-area-bottom">
        <div>
          <span className="text-[10px] text-[#806C59] uppercase line-clamp-1">{product.name}</span>
          <span className="text-sm font-bold text-[#713D45]">
            {formatCurrency(product.salePrice || product.price)}
          </span>
        </div>
        <button
          onClick={handleAddToCart}
          disabled={isOutOfStock}
          className="bg-[#713D45] text-white px-5 py-2.5 rounded text-xs font-semibold tracking-wider uppercase disabled:opacity-50 flex items-center gap-1.5 shadow"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>{isOutOfStock ? "Sold Out" : "Add to Bag"}</span>
        </button>
      </div>

      {/* Size Guide Modal */}
      {showSizeGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowSizeGuide(false)}
          />
          <div className="relative bg-[#F5F0E8] rounded-xl max-w-lg w-full p-6 shadow-2xl border border-[#927B6B]/30 z-10 text-[#352A24]">
            <h3 className="font-heading text-xl font-bold mb-3">Atelier Sizing Guide (Inches)</h3>
            <p className="text-xs text-[#806C59] mb-4">
              All AAZHI garments are tailored with generous 2-inch inner side margins for easy alterations.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-[#E9DFD1] text-[#352A24] font-semibold border-b border-[#927B6B]/30">
                    <th className="p-2">Size</th>
                    <th className="p-2">Bust</th>
                    <th className="p-2">Waist</th>
                    <th className="p-2">Hip</th>
                    <th className="p-2">Shoulder</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#927B6B]/20">
                  <tr>
                    <td className="p-2 font-bold">XS (32)</td>
                    <td className="p-2">32&quot;</td>
                    <td className="p-2">26&quot;</td>
                    <td className="p-2">35&quot;</td>
                    <td className="p-2">13.5&quot;</td>
                  </tr>
                  <tr>
                    <td className="p-2 font-bold">S (34)</td>
                    <td className="p-2">34&quot;</td>
                    <td className="p-2">28&quot;</td>
                    <td className="p-2">37&quot;</td>
                    <td className="p-2">14.0&quot;</td>
                  </tr>
                  <tr>
                    <td className="p-2 font-bold">M (36)</td>
                    <td className="p-2">36&quot;</td>
                    <td className="p-2">30&quot;</td>
                    <td className="p-2">39&quot;</td>
                    <td className="p-2">14.5&quot;</td>
                  </tr>
                  <tr>
                    <td className="p-2 font-bold">L (38)</td>
                    <td className="p-2">38&quot;</td>
                    <td className="p-2">32&quot;</td>
                    <td className="p-2">41&quot;</td>
                    <td className="p-2">15.0&quot;</td>
                  </tr>
                  <tr>
                    <td className="p-2 font-bold">XL (40)</td>
                    <td className="p-2">40&quot;</td>
                    <td className="p-2">34&quot;</td>
                    <td className="p-2">43&quot;</td>
                    <td className="p-2">15.5&quot;</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowSizeGuide(false)}
                className="px-4 py-2 bg-[#352A24] text-white text-xs font-semibold rounded uppercase tracking-wider"
              >
                Close Guide
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

