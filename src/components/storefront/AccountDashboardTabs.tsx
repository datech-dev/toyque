"use client";

import { useState } from "react";
import { User, Baby, MapPin, Package, TicketPercent } from "lucide-react";

type TabId = "account" | "children" | "offers" | "addresses" | "orders";

interface AccountDashboardTabsProps {
  initialTab?: TabId;
  accountContent: React.ReactNode;
  childrenContent: React.ReactNode;
  offersContent?: React.ReactNode;
  addressesContent: React.ReactNode;
  ordersContent: React.ReactNode;
  counts: {
    children: number;
    offers?: number;
    addresses: number;
    orders: number;
  };
}

export function AccountDashboardTabs({
  initialTab = "account",
  accountContent,
  childrenContent,
  offersContent,
  addressesContent,
  ordersContent,
  counts,
}: AccountDashboardTabsProps) {
  const [activeTab, setActiveTab] = useState<TabId>(initialTab);

  const tabs: Array<{ id: TabId; label: string; icon: React.ReactNode; count?: number }> = [
    { id: "account", label: "My Profile", icon: <User className="w-4 h-4" /> },
    {
      id: "children",
      label: "My Little Ones",
      icon: <Baby className="w-4 h-4" />,
      count: counts.children,
    },
    ...(offersContent
      ? [
          {
            id: "offers" as TabId,
            label: "My Offers",
            icon: <TicketPercent className="w-4 h-4" />,
            count: counts.offers,
          },
        ]
      : []),
    {
      id: "addresses",
      label: "My Addresses",
      icon: <MapPin className="w-4 h-4" />,
      count: counts.addresses,
    },
    {
      id: "orders",
      label: "My Orders",
      icon: <Package className="w-4 h-4" />,
      count: counts.orders,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-[#E2E5F0] shadow-xs">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 min-w-[130px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-colors cursor-pointer ${
                isActive
                  ? "bg-[#1E2251] text-white shadow-xs"
                  : "text-[#4A4F78] hover:bg-[#EDF3FF] hover:text-[#1E2251]"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {typeof tab.count === "number" && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                    isActive
                      ? "bg-[#FFC93C] text-[#1E2251]"
                      : "bg-[#EDF3FF] text-[#1E2251]"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div>
        {activeTab === "account" && accountContent}
        {activeTab === "children" && childrenContent}
        {activeTab === "offers" && offersContent}
        {activeTab === "addresses" && addressesContent}
        {activeTab === "orders" && ordersContent}
      </div>
    </div>
  );
}
