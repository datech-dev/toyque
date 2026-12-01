"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Calendar, Filter } from "lucide-react";

interface DashboardFilterBarProps {
  currentRange: string;
  currentChannel: string;
}

export function DashboardFilterBar({
  currentRange,
  currentChannel,
}: DashboardFilterBarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleRangeChange = (range: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("range", range);
    router.push(`/dashboard?${params.toString()}`);
  };

  const handleChannelChange = (channel: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (channel === "ALL") {
      params.delete("channel");
    } else {
      params.set("channel", channel);
    }
    router.push(`/dashboard?${params.toString()}`);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Date Range Selector */}
      <div className="inline-flex items-center gap-1.5 bg-white border border-[#EAE4DC] rounded-xl px-2.5 py-1.5 shadow-2xs">
        <Calendar className="w-3.5 h-3.5 text-slate-400" />
        <select
          value={currentRange}
          onChange={(e) => handleRangeChange(e.target.value)}
          className="bg-transparent text-xs font-medium text-[#202321] focus:outline-none cursor-pointer"
          aria-label="Filter by date range"
        >
          <option value="7d">Last 7 Days</option>
          <option value="30d">Last 30 Days</option>
          <option value="month">This Month</option>
          <option value="all">All Time</option>
        </select>
      </div>

      {/* Channel Selector */}
      <div className="inline-flex items-center gap-1.5 bg-white border border-[#EAE4DC] rounded-xl px-2.5 py-1.5 shadow-2xs">
        <Filter className="w-3.5 h-3.5 text-slate-400" />
        <select
          value={currentChannel}
          onChange={(e) => handleChannelChange(e.target.value)}
          className="bg-transparent text-xs font-medium text-[#202321] focus:outline-none cursor-pointer"
          aria-label="Filter by sales channel"
        >
          <option value="ALL">All Channels</option>
          <option value="WEBSITE_DIRECT">Website Direct</option>
          <option value="POS_STORE">POS Counter</option>
          <option value="WHATSAPP">WhatsApp</option>
        </select>
      </div>
    </div>
  );
}

