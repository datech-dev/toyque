"use client";

import React from "react";
import {
  Search,
  MessageSquare,
  Filter,
  CheckCircle2,
  Clock,
  Sparkles,
  Inbox as InboxIcon,
  RefreshCw,
} from "lucide-react";

export interface ConversationSummary {
  id: string;
  channel: "WHATSAPP" | "INSTAGRAM";
  status: "OPEN" | "WAITING_FOR_CUSTOMER" | "WAITING_FOR_STAFF" | "RESOLVED" | "ARCHIVED";
  subject?: string | null;
  senderName?: string | null;
  senderIdentifier?: string | null;
  lastMessagePreview?: string | null;
  lastMessageAt?: string | Date | null;
  unreadCount: number;
  customerId?: string | null;
  customer?: {
    id: string;
    fullName: string;
    phone: string;
    whatsappNumber?: string | null;
    instagramUsername?: string | null;
    totalOrders: number;
    lifetimeValue: any;
  } | null;
}

interface ConversationListProps {
  conversations: ConversationSummary[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  channelFilter: "ALL" | "WHATSAPP" | "INSTAGRAM";
  onChannelFilterChange: (channel: "ALL" | "WHATSAPP" | "INSTAGRAM") => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onSync?: () => void;
  isSyncing?: boolean;
}

export function ConversationList({
  conversations,
  selectedId,
  onSelect,
  channelFilter,
  onChannelFilterChange,
  searchQuery,
  onSearchChange,
  onSync,
  isSyncing = false,
}: ConversationListProps) {
  // Counts by channel
  const totalCount = conversations.length;
  const waCount = conversations.filter((c) => c.channel === "WHATSAPP").length;
  const igCount = conversations.filter((c) => c.channel === "INSTAGRAM").length;
  const unreadTotal = conversations.reduce((acc, c) => acc + (c.unreadCount || 0), 0);

  // Format relative timestamp
  const formatTime = (dateInput?: string | Date | null) => {
    if (!dateInput) return "";
    const date = new Date(dateInput);
    if (isNaN(date.getTime())) return "";
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m`;
    if (diffHours < 24) return `${diffHours}h`;
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays}d`;
    const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
  };

  return (
    <div className="flex flex-col h-full bg-white border-r border-[#EAE4DC]">
      {/* 1. Header */}
      <div className="p-4 border-b border-[#EAE4DC]">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <h1 className="text-base font-bold text-[#202321] tracking-tight">Unified Inbox</h1>
            {unreadTotal > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#B38B45] text-white">
                {unreadTotal} new
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#888] font-mono">{totalCount} total</span>
            {onSync && (
              <button
                type="button"
                onClick={onSync}
                disabled={isSyncing}
                title="Sync Instagram Conversations"
                className="p-1 rounded-lg border border-[#EAE4DC] hover:bg-[#F3EBD8] text-[#666] hover:text-[#202321] transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin text-[#B38B45]" : ""}`} />
              </button>
            )}
          </div>
        </div>

        {/* Channel Filter Tabs */}
        <div className="flex rounded-xl bg-[#FAF8F5] p-1 border border-[#EAE4DC] text-xs font-semibold">
          <button
            type="button"
            onClick={() => onChannelFilterChange("ALL")}
            className={`flex-1 py-1.5 px-2 rounded-lg text-center transition ${
              channelFilter === "ALL"
                ? "bg-white text-[#202321] shadow-xs font-bold"
                : "text-[#777] hover:text-[#202321]"
            }`}
          >
            All ({totalCount})
          </button>
          <button
            type="button"
            onClick={() => onChannelFilterChange("WHATSAPP")}
            className={`flex-1 py-1.5 px-2 rounded-lg flex items-center justify-center gap-1.5 transition ${
              channelFilter === "WHATSAPP"
                ? "bg-white text-[#1E7E34] shadow-xs font-bold"
                : "text-[#777] hover:text-[#1E7E34]"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-[#25D366]" />
            <span>WhatsApp ({waCount})</span>
          </button>
          <button
            type="button"
            onClick={() => onChannelFilterChange("INSTAGRAM")}
            className={`flex-1 py-1.5 px-2 rounded-lg flex items-center justify-center gap-1.5 transition ${
              channelFilter === "INSTAGRAM"
                ? "bg-white text-[#A01B5E] shadow-xs font-bold"
                : "text-[#777] hover:text-[#A01B5E]"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-[#DD2A7B]" />
            <span>Instagram ({igCount})</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative mt-3">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#999]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search contact, phone, @handle..."
            className="w-full pl-9 pr-3 py-1.5 bg-[#FAF8F5] border border-[#EAE4DC] rounded-xl text-xs text-[#202321] placeholder-[#999] focus:outline-none focus:border-[#B38B45]"
          />
        </div>

        </div>

      {/* 2. Conversations List */}
      <div className="flex-1 overflow-y-auto divide-y divide-[#F3EBD8]">
        {conversations.length === 0 ? (
          <div className="p-8 text-center text-[#888]">
            <InboxIcon className="w-8 h-8 mx-auto text-[#CCC] mb-2" />
            <p className="text-xs font-semibold text-[#202321]">No conversations found</p>
            <p className="text-[11px] text-[#888] mt-0.5">Try adjusting your filters or search keywords.</p>
          </div>
        ) : (
          conversations.map((conv) => {
            const isSelected = conv.id === selectedId;
            const isWhatsApp = conv.channel === "WHATSAPP";
            const displayName =
              conv.customer?.fullName ||
              conv.senderName ||
              (isWhatsApp ? conv.senderIdentifier : `@${conv.senderIdentifier}`);

            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => onSelect(conv.id)}
                className={`w-full text-left p-3.5 transition flex items-start gap-3 hover:bg-[#FAF8F5] relative ${
                  isSelected ? "bg-[#FAF4E7] border-l-4 border-l-[#B38B45]" : ""
                }`}
              >
                {/* Avatar */}
                <div className="relative shrink-0">
                  <div className="w-10 h-10 rounded-full bg-[#F3EBD8] border border-[#EAE4DC] flex items-center justify-center font-bold text-sm text-[#B38B45]">
                    {displayName?.charAt(0)?.toUpperCase() || "C"}
                  </div>
                  <div
                    className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white flex items-center justify-center text-[8px] font-bold ${
                      isWhatsApp ? "bg-[#25D366] text-white" : "bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white"
                    }`}
                  >
                    {isWhatsApp ? "W" : "I"}
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <span className="font-bold text-xs text-[#202321] truncate">{displayName}</span>
                    <span className="text-[10px] text-[#999] shrink-0 font-mono" suppressHydrationWarning>
                      {formatTime(conv.lastMessageAt)}
                    </span>
                  </div>

                  <p className="text-xs text-[#666] truncate mb-1">
                    {conv.lastMessagePreview || "No messages yet"}
                  </p>

                  <div className="flex items-center justify-between gap-2">
                    

                    {conv.unreadCount > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#B38B45] text-white">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
