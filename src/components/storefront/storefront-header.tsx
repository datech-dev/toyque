"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Search, Heart, ShoppingBag, User, Menu, X, ArrowUpRight, Loader2, ArrowRight } from "lucide-react";
import { useCart } from "@/context/cart-context";
import { useWishlist } from "@/context/wishlist-context";
import { CartDrawer } from "./cart-drawer";
import { formatCurrency } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Shop all", href: "/shop" },
  { label: "Hair accessories", href: "/shop?category=hair-accessories" },
  { label: "Jewellery", href: "/shop?category=jewellery" },
  { label: "Kids' toys", href: "/shop?category=kids-toys" },
  { label: "Earring sets", href: "/shop?category=earrings" },
  { label: "Scrunchies", href: "/shop?category=scrunchies" },
  { label: "New arrivals", href: "/shop?sort=newest" },
  { label: "Our Story", href: "/#about" },
];

export function StorefrontHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const { totalItems, openCart } = useCart();
  const { totalItems: wishlistCount } = useWishlist();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Instant Search State
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Debounced search query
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

  // Click outside to close search dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Keyboard navigation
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
    } else if (e.key === "Enter") {
      if (selectedIndex >= 0 && searchResults[selectedIndex]) {
        e.preventDefault();
        const selected = searchResults[selectedIndex];
        setShowSearchDropdown(false);
        router.push(`/product/${selected.id}`);
      }
    } else if (e.key === "Escape") {
      setShowSearchDropdown(false);
    }
  };

  const userRole = (session?.user as { role?: string })?.role;
  const isLoggedIn = !!session?.user;
  const accountHref = isLoggedIn
    ? userRole === "CUSTOMER"
      ? "/account"
      : "/dashboard"
    : "/login";
  const accountLabel = isLoggedIn
    ? session?.user?.name
      ? session.user.name.split(" ")[0]
      : "My Account"
    : "Log in";

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) {
      setShowSearchDropdown(false);
      setIsMobileMenuOpen(false);
      router.push(`/shop?search=${encodeURIComponent(q)}`);
    }
  };

  return (
    <>
      <header className="ref-header">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#FF4D8D] via-[#FFB703] via-[#06D6A0] to-[#00B4D8]" />
        <div className="ref-header-inner">
          {/* Mobile menu trigger */}
          <button
            type="button"
            className="lg:hidden p-2 text-[#460329] hover:bg-[#FAF6EE] rounded-lg border-0 bg-transparent cursor-pointer"
            onClick={() => setIsMobileMenuOpen(true)}
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Brand Logo - Same official transparent logo as dashboard */}
          <Link
            href="/"
            className="flex items-center group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B38B45] rounded-lg transition-opacity hover:opacity-90 py-0.5"
            aria-label="Toyque home"
          >
            <div className="relative w-32 h-10 sm:w-44 sm:h-12 md:w-48 md:h-14 flex items-center shrink-0">
              <Image
                src="/images/toyque-logo.png"
                alt="Toyque"
                fill
                sizes="(max-width: 640px) 128px, 192px"
                className="object-contain object-left"
                unoptimized
                priority
              />
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="ref-desktop-nav" aria-label="Main navigation">
            {NAV_LINKS.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  className={isActive ? "is-active" : ""}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Header Actions */}
          <div className="ref-header-actions">
            {/* Search Input Capsule with Instant Dropdown */}
            <div ref={searchContainerRef} className="relative">
              <form
                className="header-search-form"
                onSubmit={handleSearchSubmit}
                role="search"
              >
                {isSearching ? (
                  <Loader2 className="w-3.5 h-3.5 text-[#B38B45] animate-spin" aria-hidden="true" />
                ) : (
                  <Search aria-hidden="true" />
                )}
                <input
                  type="search"
                  name="q"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => {
                    if (searchQuery.trim().length >= 2) setShowSearchDropdown(true);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="Search hair clips, jewellery, toys & essentials..."
                  aria-label="Search catalogue"
                  autoComplete="off"
                />
              </form>

              {/* Instant Search Results Dropdown */}
              {showSearchDropdown && (
                <div
                  className="absolute right-0 top-full mt-2 w-80 sm:w-96 max-w-[calc(100vw-2rem)] bg-white rounded-2xl border border-[#EAE4DC] shadow-2xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150"
                  role="listbox"
                >
                  <div className="p-3 bg-[#FAF8F5] border-b border-[#EAE4DC] flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#202321] tracking-wider uppercase text-[10px]">
                      {isSearching
                        ? "Searching creations..."
                        : searchResults.length > 0
                        ? `Found ${searchResults.length} creations`
                        : "No exact match"}
                    </span>
                    <span className="text-[10px] text-slate-400">Esc to close</span>
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-[#F5EFE6]">
                    {isSearching && searchResults.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-[#B38B45]" />
                        <span>Searching catalog...</span>
                      </div>
                    ) : searchResults.length === 0 ? (
                      <div className="p-6 text-center space-y-1.5">
                        <p className="text-xs font-semibold text-[#202321]">
                          No creations found for &ldquo;{searchQuery}&rdquo;
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Try searching by category, material, or browse our latest arrivals.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setShowSearchDropdown(false);
                            router.push("/shop");
                          }}
                          className="mt-2 text-xs text-[#B38B45] font-semibold hover:underline"
                        >
                          Explore full catalog &rarr;
                        </button>
                      </div>
                    ) : (
                      searchResults.map((item, idx) => {
                        const isSelected = selectedIndex === idx;
                        return (
                          <Link
                            key={item.id}
                            href={`/product/${item.id}`}
                            onClick={() => {
                              setShowSearchDropdown(false);
                              setSearchQuery("");
                            }}
                            className={`flex items-center gap-3 p-3 transition-colors ${
                              isSelected
                                ? "bg-[#FAF6EE] text-[#460329]"
                                : "hover:bg-[#FAF8F5] text-[#202321]"
                            }`}
                            role="option"
                            aria-selected={isSelected}
                          >
                            <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-[#EAE4DC] bg-[#FAF8F5] shrink-0">
                              <Image
                                src={item.imageUrl}
                                alt={item.name}
                                fill
                                sizes="48px"
                                className="object-cover"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-xs font-semibold truncate block">
                                  {item.name}
                                </span>
                                <span className="text-xs font-bold text-[#B38B45] shrink-0">
                                  {formatCurrency(item.price)}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 mt-0.5 text-[10px] text-slate-500">
                                <span className="capitalize">{item.categoryName}</span>
                                <span>•</span>
                                <span
                                  className={`font-semibold ${
                                    item.inStock ? "text-emerald-600" : "text-amber-600"
                                  }`}
                                >
                                  {item.inStock ? "In Stock" : "Sold Out"}
                                </span>
                              </div>
                            </div>
                          </Link>
                        );
                      })
                    )}
                  </div>

                  {searchResults.length > 0 && (
                    <div className="p-2.5 bg-[#FAF8F5] border-t border-[#EAE4DC] text-center">
                      <button
                        type="button"
                        onClick={() => {
                          setShowSearchDropdown(false);
                          router.push(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
                        }}
                        className="text-xs font-semibold text-[#460329] hover:underline inline-flex items-center gap-1"
                      >
                        <span>View all results for &ldquo;{searchQuery}&rdquo;</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Favourites Heart */}
            <Link
              href="/shop?saved=1"
              className="saved-nav"
              aria-label="View saved favourites"
              title="Saved favourites"
            >
              <Heart className={wishlistCount > 0 ? "fill-[#7b274c] stroke-[#7b274c]" : ""} />
              <span data-saved-count>{wishlistCount}</span>
            </Link>

            {/* Shopping Bag Button */}
            <button
              type="button"
              className="header-cart-btn"
              onClick={openCart}
              aria-label="View shopping bag"
              title="View bag"
            >
              <ShoppingBag />
              {totalItems > 0 && <span className="cart-pill">{totalItems}</span>}
            </button>

            {/* Account / Login Button */}
            <Link
              href={accountHref}
              className="header-login-btn"
              aria-label={isLoggedIn ? "Account Profile" : "Account Login"}
              title={isLoggedIn ? `Signed in as ${session?.user?.name || "User"}` : "Sign In"}
            >
              <User className="w-4 h-4" />
              <span>{accountLabel}</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Menu */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-[#200615]/60 backdrop-blur-xs"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-4/5 max-w-sm bg-[#FFFDF9] p-6 shadow-2xl flex flex-col justify-between border-r border-[#ebdcd0] animate-in slide-in-from-left duration-200">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#ebdcd0]">
                <Link
                  href="/"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center py-1"
                  aria-label="Toyque Home"
                >
                  <div className="relative w-40 h-12 flex items-center">
                    <Image
                      src="/images/toyque-logo.png"
                      alt="Toyque"
                      fill
                      sizes="160px"
                      className="object-contain object-left"
                      unoptimized
                    />
                  </div>
                </Link>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg text-[#460329] hover:bg-[#F9ECEA] border-0 bg-transparent cursor-pointer"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Mobile Search */}
              <form onSubmit={handleSearchSubmit} className="mt-4 mb-3">
                <div className="relative">
                  <input
                    type="search"
                    placeholder="Search catalogue..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full py-2.5 pl-10 pr-4 rounded-full border border-[#ebdcd0] bg-[#faf6ee] text-xs text-[#2c1620] outline-none focus:border-[#460329]"
                  />
                  {isSearching ? (
                    <Loader2 className="w-4 h-4 text-[#B38B45] animate-spin absolute left-3.5 top-3" />
                  ) : (
                    <Search className="w-4 h-4 text-[#8c766b] absolute left-3.5 top-3 pointer-events-none" />
                  )}
                </div>
              </form>

              {/* Mobile Live Results Mini List */}
              {searchQuery.trim().length >= 2 && searchResults.length > 0 && (
                <div className="mb-4 max-h-48 overflow-y-auto divide-y divide-[#ebdcd0]/40 rounded-xl bg-[#FAF6EE] border border-[#ebdcd0] p-1.5">
                  {searchResults.slice(0, 4).map((item) => (
                    <Link
                      key={item.id}
                      href={`/product/${item.id}`}
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        setSearchQuery("");
                      }}
                      className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-white transition-colors"
                    >
                      <div className="relative w-9 h-9 rounded overflow-hidden shrink-0 bg-white border border-[#ebdcd0]">
                        <Image src={item.imageUrl} alt={item.name} fill sizes="36px" className="object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-[#2c1620] truncate">{item.name}</p>
                        <p className="text-[10px] text-[#B38B45] font-bold">{formatCurrency(item.price)}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}

              {/* Navigation Links */}
              <nav className="space-y-1">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.label}
                    href={link.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center justify-between py-3 text-sm font-serif text-[#3e2934] hover:text-[#460329] border-b border-[#ebdcd0]/60 transition-colors"
                  >
                    <span>{link.label}</span>
                    <ArrowUpRight className="w-4 h-4 text-[#ba998c]" />
                  </Link>
                ))}
                <Link
                  href="/shop?saved=1"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center justify-between py-3 text-sm font-serif text-[#3e2934] hover:text-[#460329] border-b border-[#ebdcd0]/60 transition-colors"
                >
                  <span>Saved Favourites ({wishlistCount})</span>
                  <Heart className="w-4 h-4 text-[#ba998c]" />
                </Link>
              </nav>
            </div>

            <div className="pt-6 border-t border-[#ebdcd0] space-y-3">
              <Link
                href={accountHref}
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-2 text-sm text-[#460329] font-medium"
              >
                <User className="w-4 h-4 text-[#8b3e55]" /> {accountLabel}
              </Link>
              <div className="text-xs text-[#8c6e61]">
                Small treasures · Everyday elegance
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Cart Drawer */}
      <CartDrawer />
    </>
  );
}
