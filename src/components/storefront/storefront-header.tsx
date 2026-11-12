"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, ShoppingBag, User, Menu, X, Heart } from "lucide-react";
import { useCart } from "@/context/cart-context";
import { useWishlist } from "@/context/wishlist-context";
import { SearchOverlay } from "./search-overlay";
import { CartDrawer } from "./cart-drawer";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "New Arrivals", href: "/shop?sort=newest" },
  { label: "Collections", href: "/collections" },
  { label: "Categories", href: "/shop" },
  { label: "About Us", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export function StorefrontHeader() {
  const pathname = usePathname();
  const { totalItems, openCart } = useCart();
  const { totalItems: wishlistCount } = useWishlist();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 w-full transition-all duration-300",
          isScrolled
            ? "bg-[#F5F0E8]/95 backdrop-blur-md shadow-sm border-b border-[#927B6B]/20 py-3"
            : "bg-[#F5F0E8] border-b border-[#927B6B]/15 py-4 lg:py-5"
        )}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4">
            {/* Left: Mobile Menu Toggle & Desktop Navigation */}
            <div className="flex items-center gap-6 flex-1">
              {/* Mobile Menu Button */}
              <button
                onClick={() => setIsMobileMenuOpen(true)}
                className="lg:hidden p-1.5 text-[#352A24] hover:text-[#713D45] transition-colors"
                aria-label="Open mobile navigation"
              >
                <Menu className="w-5 h-5" />
              </button>

              {/* Desktop Nav Links */}
              <nav className="hidden lg:flex items-center gap-8 text-xs font-medium tracking-widest uppercase text-[#352A24]">
                {NAV_LINKS.map((link) => {
                  const isActive = pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href.split("?")[0]));
                  return (
                    <Link
                      key={link.label}
                      href={link.href}
                      className={cn(
                        "relative py-1 transition-colors hover:text-[#713D45]",
                        isActive ? "text-[#713D45] font-semibold" : "text-[#352A24]"
                      )}
                    >
                      {link.label}
                      {isActive && (
                        <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#713D45] rounded-full" />
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* Center: AAZHI Brand Logo */}
            <div className="flex-shrink-0 text-center">
              <Link href="/" className="inline-block group">
                <span className="font-heading text-2xl sm:text-3xl lg:text-4xl font-bold tracking-[0.25em] text-[#352A24] group-hover:text-[#713D45] transition-colors">
                  AAZHI
                </span>
                <span className="block text-[9px] uppercase tracking-[0.35em] text-[#806C59] mt-0.5 font-sans">
                  Haute Couture
                </span>
              </Link>
            </div>

            {/* Right: Actions (Search, Wishlist, Account, Cart) */}
            <div className="flex items-center justify-end gap-3 sm:gap-5 flex-1 text-[#352A24]">
              {/* Search Icon */}
              <button
                onClick={() => setIsSearchOpen(true)}
                className="p-1.5 hover:text-[#713D45] transition-colors"
                aria-label="Search collection"
              >
                <Search className="w-5 h-5" />
              </button>

              {/* Wishlist */}
              <Link
                href="/account/wishlist"
                className="relative p-1.5 hover:text-[#713D45] transition-colors"
                aria-label="Wishlist"
              >
                <Heart className="w-5 h-5" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#713D45] text-white text-[10px] font-bold flex items-center justify-center">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              {/* Account Link */}
              <Link
                href="/account"
                className="p-1.5 hover:text-[#713D45] transition-colors"
                aria-label="Customer account"
              >
                <User className="w-5 h-5" />
              </Link>

              {/* Shopping Bag with live count badge */}
              <button
                onClick={openCart}
                className="relative p-1.5 hover:text-[#713D45] transition-colors"
                aria-label="Open shopping bag"
              >
                <ShoppingBag className="w-5 h-5" />
                {totalItems > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#713D45] text-white text-[10px] font-bold flex items-center justify-center animate-fade-in-scale">
                    {totalItems}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-[#352A24]/60 backdrop-blur-sm"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <aside
            aria-label="Mobile Navigation"
            className="fixed inset-y-0 left-0 w-4/5 max-w-sm bg-[#F5F0E8] p-6 shadow-2xl flex flex-col justify-between border-r border-[#927B6B]/20"
          >
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-[#927B6B]/20">
                <Link
                  href="/"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="font-heading text-2xl font-bold tracking-[0.2em] text-[#352A24]"
                >
                  AAZHI
                </Link>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-1 rounded-full text-[#352A24] hover:bg-[#E9DFD1]"
                  aria-label="Close menu"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <nav className="mt-8 space-y-5">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.label}
                    href={link.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="block text-sm font-semibold tracking-widest uppercase text-[#352A24] hover:text-[#713D45] py-2 border-b border-[#927B6B]/10 transition-colors"
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  href="/track-order"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="block text-sm font-semibold tracking-widest uppercase text-[#806C59] hover:text-[#713D45] py-2 border-b border-[#927B6B]/10 transition-colors"
                >
                  Track Order
                </Link>
              </nav>
            </div>

            <div className="pt-6 border-t border-[#927B6B]/20 space-y-3">
              <Link
                href="/account"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-2 text-sm text-[#352A24] font-medium"
              >
                <User className="w-4 h-4 text-[#713D45]" /> My Account
              </Link>
              <Link
                href="/contact"
                onClick={() => setIsMobileMenuOpen(false)}
                className="block text-xs text-[#806C59]"
              >
                Atelier: 142, TTK Road, Alwarpet, Chennai
              </Link>
            </div>
          </aside>
        </div>
      )}

      {/* Global Modals */}
      <SearchOverlay isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
      <CartDrawer />
    </>
  );
}

