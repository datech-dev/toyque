"use client";

import { useState } from "react";
import {
  Search,
  Bell,
  Menu,
  X,
  LogOut,
  Settings,
  Store,
  LayoutDashboard,
  ShoppingBag,
  Package,
  Tag,
  Warehouse,
  Barcode,
  RotateCcw,
  Users,
  CreditCard,
  BarChart3,
  UserCog,
  Activity,
} from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";

interface TopbarProps {
  user: {
    name: string;
    email: string;
    role: string;
  } | null;
  notificationCount?: number;
}

const mobileDrawerItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/analytics", label: "Visitor Analytics & SEO", icon: Activity },
  { href: "/orders", label: "Orders", icon: ShoppingBag },
  { href: "/pos", label: "Point of Sale (POS)", icon: Store },
  { href: "/products", label: "Products & Catalog", icon: Package },
  { href: "/barcode-labels", label: "Barcode Labels", icon: Tag },
  { href: "/inventory", label: "Inventory & Stock", icon: Warehouse },
  { href: "/scan-to-pack", label: "Scan to Pack", icon: Barcode },
  { href: "/returns", label: "Returns & Restock", icon: RotateCcw },
  { href: "/customers", label: "Customers & CRM", icon: Users },
  { href: "/payments", label: "Payments", icon: CreditCard },
  { href: "/reports", label: "Profitability Reports", icon: BarChart3 },
  { href: "/staff", label: "Staff & RBAC", icon: UserCog },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Topbar({ user, notificationCount = 0 }: TopbarProps) {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showMobileDrawer, setShowMobileDrawer] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);
  const pathname = usePathname();

  const handleSignOut = async () => {
    setIsSigningOut(true);
    setShowUserMenu(false);
    await signOut({ callbackUrl: "/login" });
  };

  const rawName = user?.name?.trim() || "Toyque";
  const roleLabel = user?.role || "STAFF";
  const displayName =
    rawName.replace(new RegExp(`\\s*${roleLabel}$`, "i"), "").trim() || rawName;

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-14 sm:h-16 px-4 lg:px-6 bg-white border-b border-[#EAE4DC] shadow-xs">
      {/* Left: Mobile Menu Button & Brand Logo */}
      <div className="flex items-center gap-1.5">
        <button
          className="lg:hidden -ml-1.5 p-2 rounded-xl text-[#202321] hover:bg-[#FAF6F0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B38B45] transition-colors"
          onClick={() => setShowMobileDrawer(!showMobileDrawer)}
          aria-label="Toggle navigation drawer"
          aria-expanded={showMobileDrawer}
        >
          {showMobileDrawer ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        <Link
          href="/dashboard"
          className="flex items-center ml-1 lg:ml-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B38B45] rounded-lg transition-opacity hover:opacity-90"
          aria-label="Toyque Dashboard"
        >
          <div className="relative w-[96px] sm:w-[108px] md:w-[116px] h-12 flex items-center">
            <Image
              src="/images/toyque-logo.png"
              alt="Toyque"
              fill
              sizes="(max-width: 640px) 96px, 116px"
              className="object-contain object-center"
              unoptimized
              priority
            />
          </div>
        </Link>
      </div>

      {/* Center: Global Search (Desktop) */}
      <div className="flex-1 max-w-md mx-4 hidden md:flex items-center">
        <div className="relative w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search customers, orders, products, SKUs..."
            className="w-full pl-10 pr-12 py-1.5 text-xs bg-[#FAF8F5] border border-[#EAE4DC] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#B38B45]/40 focus:bg-white transition-all text-[#202321] placeholder:text-slate-400 focus-visible:ring-2 focus-visible:ring-[#B38B45]"
          />
          <kbd className="absolute right-3 top-1/2 -translate-y-1/2 hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono font-medium text-slate-400 bg-white border border-[#EAE4DC] rounded-md">
            ⌘K
          </kbd>
        </div>
      </div>

      {/* Right: Notifications & User Profile */}
      <div className="flex items-center gap-2">
        {/* Notification Bell */}
        <Link
          href="/notifications"
          className="relative p-2 rounded-xl text-[#202321] hover:bg-[#FAF6F0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B38B45] transition-colors"
          aria-label="View notifications"
        >
          <Bell className="w-4 h-4" />
          {notificationCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#B38B45] ring-2 ring-white" />
          )}
        </Link>

        {/* User Profile Pill & Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 pl-2 pr-3 py-1 rounded-xl bg-[#FAF8F5] hover:bg-[#F5EFE6] border border-[#EAE4DC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B38B45] transition-all text-left"
            aria-label="User account menu"
            aria-expanded={showUserMenu}
          >
            <div className="w-7 h-7 rounded-lg bg-[#202321] text-white flex items-center justify-center text-xs font-semibold shadow-xs">
              {getInitials(displayName)}
            </div>
            <div className="hidden sm:flex flex-col">
              <span className="text-xs font-semibold text-[#202321] leading-tight truncate max-w-[120px]">
                {displayName}
              </span>
              <span className="text-[10px] text-slate-500 leading-tight">
                {roleLabel}
              </span>
            </div>
          </button>

          {/* User Menu Dropdown */}
          {showUserMenu && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowUserMenu(false)}
              />
              <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-[#EAE4DC] shadow-lg py-2 z-50 text-xs">
                <div className="px-4 py-2 border-b border-[#EAE4DC]/60">
                  <p className="font-semibold text-[#202321]">{displayName}</p>
                  <p className="text-slate-500 truncate">{user?.email}</p>
                </div>
                <div className="py-1">
                  <Link
                    href="/settings"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-[#202321] hover:bg-[#FAF8F5] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B38B45]"
                  >
                    <Settings className="w-4 h-4 text-slate-500" /> Settings &amp; Store Info
                  </Link>
                  <Link
                    href="/"
                    target="_blank"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-[#202321] hover:bg-[#FAF8F5] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B38B45]"
                  >
                    <Store className="w-4 h-4 text-slate-500" /> Open Customer Storefront
                  </Link>
                </div>
                <div className="pt-1 border-t border-[#EAE4DC]/60">
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={isSigningOut}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-rose-700 hover:bg-rose-50 transition-colors text-left font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-50 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" /> {isSigningOut ? "Signing out..." : "Sign out"}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {showMobileDrawer && (
        <>
          <div
            className="fixed inset-0 bg-[#202321]/40 z-40 backdrop-blur-xs lg:hidden"
            onClick={() => setShowMobileDrawer(false)}
          />
          <div className="fixed top-0 left-0 bottom-0 w-72 z-50 bg-white border-r border-[#EAE4DC] shadow-2xl p-4 lg:hidden flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-[#EAE4DC]">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#202321] text-white flex items-center justify-center font-bold text-xs">
                  RA
                </div>
                <span className="font-heading font-bold text-sm text-[#202321]">
                  Toyque
                </span>
              </div>
              <button
                onClick={() => setShowMobileDrawer(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-[#FAF8F5] focus-visible:ring-2 focus-visible:ring-[#B38B45]"
                aria-label="Close navigation drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto py-3 space-y-1">
              {mobileDrawerItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/dashboard" && pathname.startsWith(item.href));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setShowMobileDrawer(false)}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B38B45]",
                      isActive
                        ? "bg-[#F7F2E7] text-[#B38B45] font-semibold border-l-3 border-[#B38B45]"
                        : "text-[#202321] hover:bg-[#FAF8F5]"
                    )}
                  >
                    <Icon className={cn("w-4 h-4", isActive ? "text-[#B38B45]" : "text-slate-500")} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="pt-3 border-t border-[#EAE4DC]">
              <Link
                href="/"
                target="_blank"
                onClick={() => setShowMobileDrawer(false)}
                className="flex items-center justify-center gap-2 w-full py-2 text-xs font-medium rounded-xl bg-[#FAF8F5] hover:bg-[#F5EFE6] text-[#202321] transition-colors"
              >
                <Store className="w-4 h-4" /> Open Storefront
              </Link>
            </div>
          </div>
        </>
      )}
    </header>
  );
}
