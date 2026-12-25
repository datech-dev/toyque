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
      const timer = setTimeout(() => inputRef.current?.focus(), 100);
      return () => clearTimeout(timer);
    }
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setQuery("");
      setResults([]);
    });
    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!query.trim() || query.length < 2) {
      let active = true;
      Promise.resolve().then(() => {
        if (active) setResults([]);
      });
      return () => {
        active = false;
      };
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/storefront/search?q=${encodeURIComponent(query)}`);
        if (res.ok) {
          const data = await res.json();
          setResults(data.results || data.products || []);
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
        className="fixed inset-0 bg-[#1F2421]/75 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />

      <div className="relative max-w-4xl mx-auto mt-16 sm:mt-24 px-4 z-50">
        <div className="bg-[#FDFBF7] rounded-xl shadow-2xl border border-[#EAE4DC] overflow-hidden">
          {/* Search Header */}
          <div className="p-4 sm:p-6 border-b border-[#EAE4DC] flex items-center gap-3">
            <Search className="w-5 h-5 text-[#6B7280] flex-shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search wooden toys, sensory puzzles, hair accessories, or gift sets..."
              className="flex-1 bg-transparent text-[#1F2421] placeholder-[#6B7280] text-base sm:text-lg outline-none font-sans"
            />
            {loading && <Loader2 className="w-5 h-5 animate-spin text-[#9A6B00]" />}
            <button
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-[#F8F4EE] text-[#1F2421] transition-colors"
              aria-label="Close search"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Category Suggestions */}
          {!query && (
            <div className="p-6 bg-[#F8F4EE]">
              <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-3">
                Popular Discoveries
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  "Wooden Toys",
                  "Sensory Puzzles",
                  "Hair Clips",
                  "Kids Jewellery",
                  "Gift Sets",
                  "STEM Toys",
                ].map((tag) => (
                  <button
                    key={tag}
                    onClick={() => setQuery(tag)}
                    className="px-3.5 py-1.5 rounded-full bg-white text-xs font-medium text-[#1F2421] border border-[#EAE4DC] hover:border-[#D4AF37] hover:text-[#9A6B00] transition-colors"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Search Results */}
          {query.trim().length >= 2 && (
            <div className="max-h-[60vh] overflow-y-auto p-4 sm:p-6 divide-y divide-[#EAE4DC]">
              {results.length === 0 && !loading ? (
                <div className="py-12 text-center text-[#6B7280]">
                  <p className="font-heading text-lg">No toys or accessories found matching &quot;{query}&quot;</p>
                  <p className="text-xs mt-1">Try searching for wooden toys, sensory puzzles, hair clips, or gift sets.</p>
                </div>
              ) : (
                results.map((product) => (
                  <Link
                    key={product.id}
                    href={`/product/${product.id}`}
                    onClick={onClose}
                    className="flex items-center gap-4 py-3 hover:bg-[#F8F4EE] px-2 rounded-lg transition-colors group"
                  >
                    <div className="relative w-14 h-16 rounded overflow-hidden bg-[#F8F4EE] flex-shrink-0">
                      {product.imageUrl || product.primaryImage ? (
                        <Image
                          src={product.imageUrl || product.primaryImage}
                          alt={product.name}
                          fill
                          className="object-cover"
                          sizes="60px"
                        />
                      ) : (
                        <div className="w-full h-full bg-[#F8F4EE]" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-heading text-sm font-semibold text-[#1F2421] group-hover:text-[#9A6B00] transition-colors truncate">
                        {product.name}
                      </h4>
                      {product.fabric && (
                        <div className="text-xs text-[#6B7280] mt-0.5">
                          <span>{product.fabric}</span>
                        </div>
                      )}
                      <div className="text-xs font-bold text-[#9A6B00] mt-1">
                        {formatCurrency(product.price)}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#6B7280] group-hover:text-[#9A6B00] group-hover:translate-x-1 transition-all" />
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

