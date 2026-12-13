"use client";

import { useState } from "react";
import Link from "next/link";
import { formatCurrency } from "@/lib/utils";

export interface ProductCardProps {
  product: {
    id: string;
    sku: string;
    name: string;
    price: number;
    salePrice?: number | null;
    availableQuantity: number;
    color?: string | null;
    category?: { name: string; slug: string } | null;
    targetAgeGroup?: string | null;
    primaryImage?: string | null;
    secondaryImage?: string | null;
    variants?: Array<{
      id: string;
      name: string;
      stock: number;
      size?: string | null;
    }>;
  };
}

export function ProductCard({ product }: ProductCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  const isOutOfStock = product.availableQuantity <= 0;
  const isLowStock = product.availableQuantity > 0 && product.availableQuantity <= 5;
  const hasDiscount =
    typeof product.salePrice === "number" && product.salePrice > product.price;

  const displayImage =
    isHovered && product.secondaryImage
      ? product.secondaryImage
      : product.primaryImage || "/products/catalog/placeholder.webp";

  return (
    <Link
      href={`/product/${product.id}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group flex flex-col h-full bg-white rounded-[14px] border border-[#e2e5f0] overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_6px_20px_rgba(30,34,81,0.07)]"
    >
      {/* Image Container */}
      <div className="relative aspect-square w-full overflow-hidden bg-[#f8f9fc]">
        <img
          src={displayImage}
          alt={product.name}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />

        {/* Sold Out Badge */}
        {isOutOfStock && (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-[6px] bg-white/95 text-[#1e2251] text-[11px] font-extrabold uppercase tracking-wide border border-[#e2e5f0] shadow-xs">
            Sold out
          </span>
        )}
      </div>

      {/* Card Body */}
      <div className="p-4 flex flex-col flex-1 gap-2">
        <h3 className="text-[16px] sm:text-[17px] font-bold text-[#1e2251] leading-[1.35] line-clamp-2 fk-font-body">
          {product.name}
        </h3>

        {/* Low Stock Coral Pill */}
        {isLowStock && (
          <div>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[3px] bg-[#e8473d]/[0.07] border border-[#e8473d]/10 text-[#e8473d] text-[11px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#e8473d]" />
              <span>Only {product.availableQuantity} left</span>
            </span>
          </div>
        )}

        {/* Price */}
        <div className="mt-auto pt-1 flex items-baseline gap-2 flex-wrap">
          <span className="text-[15px] sm:text-base font-extrabold text-[#1e2251] fk-font-heading">
            {formatCurrency(product.price)}
          </span>
          {hasDiscount && product.salePrice && (
            <span className="text-xs text-[#4a4f78]/70 line-through">
              {formatCurrency(product.salePrice)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
