"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Package,
  ShoppingBag,
  CreditCard,
  Warehouse,
  Barcode,
  RotateCcw,
  BarChart3,
  UserCog,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  ExternalLink,
  Tag,
  Store,
  MessageSquare,
  Boxes,
  Activity,
  TicketPercent,
  Sparkles,
  Megaphone,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/analytics", label: "Visitor Analytics & SEO", icon: Activity },
  { href: "/orders", label: "Orders", icon: ShoppingBag },
  { href: "/inbox", label: "Inbox", icon: MessageSquare },
  { href: "/pos", label: "Point of Sale (POS)", icon: Store },
  { href: "/products", label: "Products & Catalog", icon: Package },
  { href: "/bulk-catalog", label: "Return Gifts", icon: Boxes },
  { href: "/barcode-labels", label: "Barcode Labels", icon: Tag },
  { href: "/inventory", label: "Inventory & Stock", icon: Warehouse },
  { href: "/scan-to-pack", label: "Scan to Pack", icon: Barcode },
  { href: "/returns", label: "Returns & Restock", icon: RotateCcw },
  { href: "/customers", label: "Customers & CRM", icon: Users },
  { href: "/marketing/coupons", label: "Coupons", icon: TicketPercent },
  { href: "/marketing/promotions", label: "Promotions", icon: Sparkles },
  { href: "/marketing/campaigns", label: "Campaigns", icon: Megaphone },
  { href: "/marketing/analytics", label: "Offer Analytics", icon: TrendingUp },
  { href: "/payments", label: "Payments", icon: CreditCard },
  { href: "/reports", label: "Profitability Reports", icon: BarChart3 },
  { href: "/staff", label: "Staff & RBAC", icon: UserCog },
  { href: "/settings", label: "Settings", icon: Settings },
];

interface SidebarProps {
  className?: string;
}

export function Sidebar({ className }: SidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        "hidden lg:flex flex-col h-full bg-white text-[#202321] rounded-2xl border border-[#EAE4DC] shadow-xs transition-all duration-300 py-3 px-2 shrink-0 z-20",
        collapsed ? "w-[68px]" : "w-[224px]",
        className
      )}
    >
      {/* Navigation Header / Quick Collapse Toggle */}
      <div className="px-2.5 py-1.5 mb-1 flex items-center justify-between border-b border-[#EAE4DC]/50">
        {!collapsed ? (
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-sans">
            Menu
          </span>
        ) : null}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={cn(
            "p-1.5 rounded-lg text-slate-400 hover:text-[#202321] hover:bg-[#FAF6F0] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B38B45]",
            collapsed ? "mx-auto" : ""
          )}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <PanelLeftOpen className="w-4 h-4 text-[#B38B45]" />
          ) : (
            <PanelLeftClose className="w-4 h-4 text-slate-500" />
          )}
        </button>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto py-1 space-y-1 scrollbar-hide">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href));

          return (
            <div key={item.href} className="relative group">
              <Link
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B38B45]",
                  collapsed && "justify-center px-2",
                  isActive
                    ? "bg-[#F7F2E7] text-[#B38B45] font-semibold border-l-3 border-[#B38B45] shadow-2xs"
                    : "text-[#202321] hover:bg-[#FAF6F0] hover:text-[#202321]"
                )}
                aria-label={item.label}
              >
                <Icon
                  className={cn(
                    "w-4 h-4 flex-shrink-0 transition-transform group-hover:scale-105",
                    isActive ? "text-[#B38B45]" : "text-slate-500"
                  )}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>

              {/* Tooltip in collapsed mode */}
              {collapsed && (
                <div className="absolute left-full ml-3 px-2.5 py-1 bg-[#202321] text-white text-[11px] font-medium rounded-lg shadow-lg opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity z-50 whitespace-nowrap">
                  {item.label}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom Actions: Storefront Link & Quick Collapse Pill */}
      <div className="pt-2 border-t border-[#EAE4DC] flex flex-col gap-1">
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          title="Open customer storefront"
          className={cn(
            "flex items-center text-xs font-medium text-slate-600 hover:text-[#202321] hover:bg-[#FAF6F0] rounded-xl px-3 py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B38B45]",
            collapsed ? "justify-center px-2" : "gap-2.5"
          )}
        >
          <ExternalLink className="w-4 h-4 shrink-0 text-slate-500" />
          {!collapsed && <span className="truncate">Storefront</span>}
        </Link>

        <button
          onClick={() => setCollapsed(!collapsed)}
          className={cn(
            "w-full flex items-center text-xs font-medium text-slate-500 hover:text-[#202321] hover:bg-[#FAF6F0] rounded-xl px-3 py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B38B45]",
            collapsed ? "justify-center px-2" : "gap-2.5"
          )}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <PanelLeftOpen className="w-4 h-4 text-[#B38B45]" />
          ) : (
            <>
              <PanelLeftClose className="w-4 h-4 shrink-0 text-slate-400" />
              <span className="truncate">Collapse Sidebar</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
