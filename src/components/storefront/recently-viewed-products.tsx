"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { formatCurrency } from "@/lib/utils";

export interface RecentlyViewedItem {
  id: string;
  name: string;
  price: number;
  image: string;
}

const STORAGE_KEY = "toyque_recently_viewed";

export function RecentlyViewedProducts({
  currentProduct,
}: {
  currentProduct: RecentlyViewedItem;
}) {
  const [items, setItems] = useState<RecentlyViewedItem[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed: RecentlyViewedItem[] = raw ? JSON.parse(raw) : [];
      const others = parsed.filter((p) => p.id !== currentProduct.id);
      Promise.resolve().then(() => setItems(others.slice(0, 4)));
      const updated = [currentProduct, ...others].slice(0, 8);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota / SSR errors
    }
  }, [currentProduct]);

  if (items.length === 0) return null;

  return (
    <section className="mt-12 pt-8 border-t border-[#EAE4DC]">
      <h2 className="font-heading text-lg sm:text-xl font-semibold text-[#202321] mb-4">
        Recently Viewed
      </h2>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {items.map((item) => (
          <Link
            key={item.id}
            href={`/product/${item.id}`}
            className="bg-white rounded-xl border border-[#EAE4DC] overflow-hidden hover:border-[#B38B45] transition-colors group"
          >
            <div className="relative aspect-square bg-[#FAF8F5]">
              <Image
                src={item.image}
                alt={item.name}
                fill
                sizes="(max-width: 640px) 50vw, 25vw"
                className="object-contain p-2 group-hover:scale-105 transition-transform"
              />
            </div>
            <div className="p-3">
              <p className="text-xs font-medium text-[#202321] line-clamp-1">{item.name}</p>
              <p className="text-xs font-bold text-[#9A6B00] mt-1">
                {formatCurrency(item.price)}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
