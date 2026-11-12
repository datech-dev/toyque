"use client";

import { useState, useEffect, useRef } from "react";
import { Search, X, Loader2, ArrowRight } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { formatCurrency } from "@/lib/utils";

interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SearchOverlay({ isOpen, onClose }: SearchOverlayProps) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      setQuery("");
      setResults([]);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!query.trim() || query.length < 2) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/storefront/search?q=${encodeURIComponent(query)}`);
        if (res.ok) {
          const data = await res.json();
          setResults(data.products || []);
        }
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden" role="dialog" aria-modal="true">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#352A24]/75 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />

      <div className="relative max-w-4xl mx-auto mt-16 sm:mt-24 px-4 z-50">
        <div className="bg-[#F5F0E8] rounded-xl shadow-2xl border border-[#927B6B]/20 overflow-hidden">
          {/* Search Header */}
          <div className="p-4 sm:p-6 border-b border-[#927B6B]/20 flex items-center gap-3">
            <Search className="w-5 h-5 text-[#806C59] flex-shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search handcrafted blouses, sarees, fabrics, or collections..."
              className="flex-1 bg-transparent text-[#352A24] placeholder-[#806C59] text-base sm:text-lg outline-none font-sans"
            />
            {loading && <Loader2 className="w-5 h-5 animate-spin text-[#713D45]" />}
            <button
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-[#E9DFD1] text-[#352A24] transition-colors"
              aria-label="Close search"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Category Suggestions */}
          {!query && (
            <div className="p-6 bg-[#E9DFD1]/30">
              <p className="text-xs font-semibold text-[#806C59] uppercase tracking-wider mb-3">
                Popular Discoveries
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  "Zardosi Blouses",
                  "Kanchipuram Sarees",
                  "Bridal Silk",
                  "Chanderi Anarkali",
                  "Handloom",
                  "Raw Silk",
                ].map((tag) => (
                  <button
                    key={tag}
                    onClick={() => setQuery(tag)}
                    className="px-3.5 py-1.5 rounded-full bg-white text-xs font-medium text-[#352A24] border border-[#927B6B]/20 hover:border-[#713D45] hover:text-[#713D45] transition-colors"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Search Results */}
          {query.trim().length >= 2 && (
            <div className="max-h-[60vh] overflow-y-auto p-4 sm:p-6 divide-y divide-[#927B6B]/10">
              {results.length === 0 && !loading ? (
                <div className="py-12 text-center text-[#806C59]">
                  <p className="font-heading text-lg">No garments found matching &quot;{query}&quot;</p>
                  <p className="text-xs mt-1">Try searching by fabric, silhouette, or collection.</p>
                </div>
              ) : (
                results.map((product) => (
                  <Link
                    key={product.id}
                    href={`/product/${product.id}`}
                    onClick={onClose}
                    className="flex items-center gap-4 py-3 hover:bg-[#E9DFD1]/50 px-2 rounded-lg transition-colors group"
                  >
                    <div className="relative w-14 h-16 rounded overflow-hidden bg-[#E9DFD1] flex-shrink-0">
                      {product.primaryImage ? (
                        <Image
                          src={product.primaryImage}
                          alt={product.name}
                          fill
                          className="object-cover"
                          sizes="60px"
                        />
                      ) : (
                        <div className="w-full h-full bg-[#E9DFD1]" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-heading text-sm font-semibold text-[#352A24] group-hover:text-[#713D45] transition-colors truncate">
                        {product.name}
                      </h4>
                      <div className="text-xs text-[#806C59] mt-0.5">
                        {product.fabric && <span>{product.fabric} • </span>}
                        <span>SKU: {product.sku}</span>
                      </div>
                      <div className="text-xs font-bold text-[#713D45] mt-1">
                        {formatCurrency(product.price)}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#806C59] group-hover:text-[#713D45] group-hover:translate-x-1 transition-all" />
                  </Link>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

