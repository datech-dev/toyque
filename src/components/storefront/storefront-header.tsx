"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  Search,
  Heart,
  ShoppingBag,
  User,
  Menu,
  X,
  Phone,
  MessageCircle,
  ChevronDown,
  Loader2,
  ArrowRight,
} from "lucide-react";
import { useCart } from "@/context/cart-context";
import { useWishlist } from "@/context/wishlist-context";
import { CartDrawer } from "./cart-drawer";
import { formatCurrency } from "@/lib/utils";
import { DEFAULT_MAIN_MENU, MainMenuItem } from "@/lib/storefront-menu";

interface StorefrontHeaderProps {
  navLinks?: MainMenuItem[];
}

const SEARCH_CATEGORIES = [
  { label: "All Categories", value: "" },
  { label: "0–2 Years", value: "age:0-2 Years" },
  { label: "3–5 Years", value: "age:3-5 Years" },
  { label: "6–8 Years", value: "age:6-8 Years" },
  { label: "9+ Years", value: "age:9+ Years" },
  { label: "Kids' Toys", value: "cat:kids-toys" },
  { label: "Gifts under ₹999", value: "maxPrice:999" },
  { label: "New Arrivals", value: "sort:newest" },
];

const AGE_DROPDOWN_LINKS = [
  { label: "0–2 Years (Infants & Toddlers)", href: "/shop?age=0-2+Years" },
  { label: "3–5 Years (Preschoolers)", href: "/shop?age=3-5+Years" },
  { label: "6–8 Years (Early Learners)", href: "/shop?age=6-8+Years" },
  { label: "9+ Years (Big Kids)", href: "/shop?age=9%2B+Years" },
  { label: "All Ages", href: "/shop" },
];

const TOYS_DROPDOWN_LINKS = [
  { label: "All Toys", href: "/shop" },
  { label: "Wooden & Montessori Toys", href: "/shop?category=kids-toys" },
  { label: "Sensory & Puzzles", href: "/shop?search=puzzle" },
  { label: "Gifts under ₹999", href: "/shop?maxPrice=999" },
  { label: "Bestsellers", href: "/shop?sort=popular" },
];

export function StorefrontHeader({ navLinks = DEFAULT_MAIN_MENU }: StorefrontHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const { totalItems, openCart } = useCart();
  const { totalItems: wishlistCount } = useWishlist();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSearchFilter, setSelectedSearchFilter] = useState("");
  const [openDropdown, setOpenDropdown] = useState<"age" | "toys" | null>(null);

  // Instant Search State
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      let active = true;
      Promise.resolve().then(() => {
        if (!active) return;
        setSearchResults([]);
        setShowSearchDropdown(false);
      });
      return () => {
        active = false;
      };
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      setShowSearchDropdown(true);
      try {
        const res = await fetch(`/api/storefront/search?q=${encodeURIComponent(q)}`);
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data.results || []);
          setSelectedIndex(-1);
        }
      } catch (err) {
        console.error("Search fetch failed:", err);
      } finally {
        setIsSearching(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set("search", searchQuery.trim());
    if (selectedSearchFilter) {
      const [key, val] = selectedSearchFilter.split(":");
      if (key === "age") params.set("age", val);
      if (key === "cat") params.set("category", val);
      if (key === "maxPrice") params.set("maxPrice", val);
      if (key === "sort") params.set("sort", val);
    }
    setShowSearchDropdown(false);
    setIsMobileMenuOpen(false);
    router.push(`/shop${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showSearchDropdown || searchResults.length === 0) {
      if (e.key === "Escape") setShowSearchDropdown(false);
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < searchResults.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : searchResults.length - 1));
    } else if (e.key === "Enter" && selectedIndex >= 0) {
      e.preventDefault();
      const chosen = searchResults[selectedIndex];
      if (chosen) {
        setShowSearchDropdown(false);
        router.push(`/product/${chosen.id}`);
      }
    } else if (e.key === "Escape") {
      setShowSearchDropdown(false);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-white border-b border-[#e2e5f0] shadow-[0_2px_10px_rgba(30,34,81,0.04)]">
        {/* TOP ROW */}
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-4">
          {/* Left: Tablet Menu (md..lg) + Logo */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open menu"
              className="hidden md:inline-flex lg:hidden p-2 rounded-[10px] border border-[#e2e5f0] bg-[#f8f9fc] text-[#1e2251] hover:bg-[#edf3ff] transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <Link href="/" className="flex items-center shrink-0" aria-label="Toyque Home">
              <div className="relative w-44 sm:w-52 md:w-56 h-14 sm:h-16 md:h-[68px]">
                <Image
                  src="/images/toyque-logo.png"
                  alt="Toyque"
                  fill
                  sizes="(max-width: 640px) 176px, (max-width: 768px) 208px, 224px"
                  className="object-contain object-left"
                  priority
                  unoptimized
                />
              </div>
            </Link>
          </div>

          {/* Center: Wide Pill Search Bar with Category Dropdown + Yellow Submit */}
          <div ref={searchContainerRef} className="hidden md:block flex-1 max-w-2xl relative">
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center w-full rounded-[14px] border border-[#e2e5f0] bg-white overflow-hidden focus-within:border-[#1e2251] transition-colors h-11"
            >
              <select
                aria-label="Filter by category"
                value={selectedSearchFilter}
                onChange={(e) => setSelectedSearchFilter(e.target.value)}
                className="h-full bg-[#f8f9fc] text-[#1e2251] text-xs font-bold px-3.5 border-r border-[#e2e5f0] focus:outline-none cursor-pointer shrink-0 max-w-[150px]"
              >
                {SEARCH_CATEGORIES.map((opt) => (
                  <option key={opt.label} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => searchQuery.trim().length >= 2 && setShowSearchDropdown(true)}
                onKeyDown={handleKeyDown}
                placeholder="What are you looking for?"
                aria-label="Search toys"
                className="flex-1 h-full px-4 text-sm text-[#1e2251] placeholder:text-[#4a4f78]/70 bg-transparent focus:outline-none"
              />

              <button
                type="submit"
                aria-label="Search"
                className="w-12 h-full bg-[#ffc93c] hover:bg-[#f5b400] text-[#1e2251] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                {isSearching ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4 stroke-[2.5]" />
                )}
              </button>
            </form>

            {/* Instant Search Dropdown */}
            {showSearchDropdown && (
              <div className="absolute left-0 right-0 top-full mt-2 bg-white border border-[#e2e5f0] rounded-[14px] shadow-xl z-50 overflow-hidden">
                {searchResults.length > 0 ? (
                  <div className="divide-y divide-[#e2e5f0]">
                    {searchResults.slice(0, 6).map((item, idx) => (
                      <Link
                        key={item.id}
                        href={`/product/${item.id}`}
                        onClick={() => setShowSearchDropdown(false)}
                        className={`flex items-center gap-3 px-4 py-2.5 transition-colors ${
                          idx === selectedIndex ? "bg-[#edf3ff]" : "hover:bg-[#edf3ff]/60"
                        }`}
                      >
                        <img
                          src={item.primaryImage || "/products/catalog/placeholder.webp"}
                          alt={item.name}
                          className="w-11 h-11 rounded-[10px] object-cover border border-[#e2e5f0] shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-[#1e2251] truncate">{item.name}</p>
                          <p className="text-xs text-[#4a4f78]">
                            {formatCurrency(item.price)}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#4a4f78]" />
                      </Link>
                    ))}
                    <button
                      type="button"
                      onClick={handleSearchSubmit}
                      className="w-full py-2.5 px-4 text-xs font-extrabold text-[#1e2251] bg-[#edf3ff] hover:bg-[#ffc93c] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>View all results for &ldquo;{searchQuery}&rdquo;</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : !isSearching ? (
                  <div className="p-4 text-center text-sm text-[#4a4f78]">
                    No toys found for &ldquo;{searchQuery}&rdquo;.
                  </div>
                ) : null}
              </div>
            )}
          </div>

          {/* Right: Help Pill + Account / Wishlist / Contact / Cart */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <a
              href="tel:+918220431210"
              className="hidden xl:inline-flex items-center gap-2 bg-[#edf3ff] hover:bg-[#e1ebff] text-[#1e2251] px-3.5 py-2 rounded-full text-xs font-bold transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-[#1e2251]" />
              <span>Need help choosing? +91 82204 31210</span>
            </a>

            <Link
              href={session?.user ? "/account" : "/login"}
              aria-label="Account"
              className="p-2 rounded-full text-[#1e2251] hover:bg-[#edf3ff] transition-colors"
              title={session?.user ? "My Account" : "Sign In"}
            >
              <User className="w-5 h-5" />
            </Link>

            <Link
              href="/account/wishlist"
              aria-label="Wishlist"
              className="hidden sm:inline-flex relative p-2 rounded-full text-[#1e2251] hover:bg-[#edf3ff] transition-colors"
              title="Saved Favourites"
            >
              <Heart className="w-5 h-5" />
              {wishlistCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#e8473d] text-white text-[10px] font-extrabold flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link
              href="/contact"
              aria-label="Get in touch"
              className="hidden sm:inline-flex p-2 rounded-full text-[#1e2251] hover:bg-[#edf3ff] transition-colors"
              title="Get in touch"
            >
              <MessageCircle className="w-5 h-5" />
            </Link>

            <button
              type="button"
              onClick={openCart}
              aria-label="Open cart"
              className="relative p-2 rounded-full text-[#1e2251] hover:bg-[#edf3ff] transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-5 h-5" />
              {totalItems > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#ffc93c] text-[#1e2251] text-[10px] font-extrabold flex items-center justify-center border border-[#1e2251]/10">
                  {totalItems}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* BOTTOM NAV ROW (Desktop) */}
        <nav
          aria-label="Main navigation"
          className="hidden lg:flex items-center justify-center gap-7 py-2.5 border-t border-[#e2e5f0]/80 text-[14px] font-bold text-[#1e2251] fk-font-heading"
        >
          {/* Shop by age dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setOpenDropdown("age")}
            onMouseLeave={() => setOpenDropdown(null)}
          >
            <button
              type="button"
              onClick={() => setOpenDropdown(openDropdown === "age" ? null : "age")}
              className="inline-flex items-center gap-1 py-1 hover:text-[#4a4f78] transition-colors cursor-pointer"
            >
              <span>Shop by age</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            {openDropdown === "age" && (
              <div className="absolute left-0 top-full pt-1.5 z-50 w-64">
                <div className="bg-white rounded-[14px] border border-[#e2e5f0] shadow-xl p-2 space-y-0.5">
                  {AGE_DROPDOWN_LINKS.map((item) => (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => setOpenDropdown(null)}
                      className="block px-3.5 py-2 rounded-[10px] text-sm font-semibold text-[#1e2251] hover:bg-[#edf3ff] transition-colors"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Toys dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setOpenDropdown("toys")}
            onMouseLeave={() => setOpenDropdown(null)}
          >
            <button
              type="button"
              onClick={() => setOpenDropdown(openDropdown === "toys" ? null : "toys")}
              className="inline-flex items-center gap-1 py-1 hover:text-[#4a4f78] transition-colors cursor-pointer"
            >
              <span>Toys</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            {openDropdown === "toys" && (
              <div className="absolute left-0 top-full pt-1.5 z-50 w-60">
                <div className="bg-white rounded-[14px] border border-[#e2e5f0] shadow-xl p-2 space-y-0.5">
                  {TOYS_DROPDOWN_LINKS.map((item) => (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => setOpenDropdown(null)}
                      className="block px-3.5 py-2 rounded-[10px] text-sm font-semibold text-[#1e2251] hover:bg-[#edf3ff] transition-colors"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Link
            href="/shop?sort=popular"
            className={`py-1 hover:text-[#4a4f78] transition-colors ${
              pathname === "/shop" ? "underline decoration-[#ffc93c] decoration-2 underline-offset-4" : ""
            }`}
          >
            Bestsellers
          </Link>

          <Link href="/shop?maxPrice=999" className="py-1 hover:text-[#4a4f78] transition-colors">
            Gifts under ₹999
          </Link>

          <Link href="/shop?sort=newest" className="py-1 hover:text-[#4a4f78] transition-colors">
            New arrivals
          </Link>

          {navLinks
            .filter(
              (item) =>
                !["Shop All Toys", "Kids' Toys", "New Arrivals"].includes(item.label)
            )
            .slice(0, 3)
            .map((item) => (
              <Link
                key={item.href + item.label}
                href={item.href}
                className="py-1 hover:text-[#4a4f78] transition-colors"
              >
                {item.label}
              </Link>
            ))}
        </nav>

        {/* MOBILE HAMBURGER + SEARCH BAR */}
        <div className="md:hidden px-4 pb-3 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            aria-label="Open menu"
            className="h-10 px-3 rounded-[12px] border border-[#e2e5f0] bg-[#edf3ff] hover:bg-[#ffc93c] text-[#1e2251] inline-flex items-center gap-1.5 text-xs font-extrabold transition-colors shrink-0 cursor-pointer fk-font-heading"
          >
            <Menu className="w-4 h-4 stroke-[2.5]" />
            <span>Menu</span>
          </button>

          <form
            onSubmit={handleSearchSubmit}
            className="flex items-center flex-1 rounded-[12px] border border-[#e2e5f0] bg-white overflow-hidden h-10 focus-within:border-[#1e2251]"
          >
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="What are you looking for?"
              aria-label="Search toys"
              className="flex-1 h-full px-3 text-sm text-[#1e2251] placeholder:text-[#4a4f78]/70 bg-transparent focus:outline-none min-w-0"
            />
            <button
              type="submit"
              aria-label="Search"
              className="w-10 h-full bg-[#ffc93c] hover:bg-[#f5b400] text-[#1e2251] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4 stroke-[2.5]" />
            </button>
          </form>
        </div>
      </header>

      {/* MOBILE DRAWER */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1e2251]/45 backdrop-blur-xs"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div className="relative w-80 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col z-10 overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e2e5f0]">
              <div className="relative w-36 h-11">
                <Image
                  src="/images/toyque-logo.png"
                  alt="Toyque"
                  fill
                  sizes="144px"
                  className="object-contain object-left"
                  unoptimized
                />
              </div>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Close menu"
                className="p-2 rounded-full bg-[#f8f9fc] hover:bg-[#edf3ff] text-[#1e2251] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-6 flex-1">
              <div className="space-y-2.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#4a4f78] fk-font-heading">
                  Shop by Age
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: "0–2 Years", href: "/shop?age=0-2+Years", bg: "bg-[#FFF3C4]" },
                    { label: "3–5 Years", href: "/shop?age=3-5+Years", bg: "bg-[#D8F3DC]" },
                    { label: "6–8 Years", href: "/shop?age=6-8+Years", bg: "bg-[#E0F2FE]" },
                    { label: "9+ Years", href: "/shop?age=9%2B+Years", bg: "bg-[#FFE5D9]" },
                  ].map((item) => (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={`px-3 py-2.5 rounded-[10px] ${item.bg} border border-[#e2e5f0] text-xs font-extrabold text-[#1e2251] text-center fk-font-heading`}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="space-y-1 border-t border-[#e2e5f0] pt-4">
                {[
                  { label: "All Toys", href: "/shop" },
                  { label: "Bestsellers", href: "/shop?sort=popular" },
                  { label: "Gifts under ₹999", href: "/shop?maxPrice=999" },
                  { label: "New Arrivals", href: "/shop?sort=newest" },
                  { label: "Saved Favourites", href: "/account/wishlist" },
                  { label: "Track Order", href: "/track-order" },
                  { label: "Our Story", href: "/#about" },
                  { label: "Contact Us", href: "/contact" },
                ].map((link) => (
                  <Link
                    key={link.label}
                    href={link.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center justify-between py-2.5 px-2 rounded-[10px] text-[15px] font-bold text-[#1e2251] hover:bg-[#edf3ff] transition-colors"
                  >
                    <span>{link.label}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#4a4f78]" />
                  </Link>
                ))}
              </div>
            </div>

            <div className="p-4 border-t border-[#e2e5f0] bg-[#edf3ff]">
              <a
                href="tel:+918220431210"
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-[10px] bg-white border border-[#e2e5f0] text-xs font-extrabold text-[#1e2251]"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Call Support: +91 82204 31210</span>
              </a>
            </div>
          </div>
        </div>
      )}

      <CartDrawer />
    </>
  );
}
