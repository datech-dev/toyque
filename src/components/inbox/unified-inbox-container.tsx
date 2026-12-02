"use client";

import React, { useState, useEffect, useTransition } from "react";
import { ConversationList, ConversationSummary } from "./conversation-list";
import { ChatThread, ConversationDetails } from "./chat-thread";
import { CustomerOrderPanel } from "./customer-order-panel";
import { CreateOrderModal } from "./create-order-modal";
import {
  getConversationsAction,
  getConversationDetailsAction,
  sendMessageAction,
  updateConversationStatusAction,
  markConversationAsReadAction,
  syncInstagramConversationsAction,
} from "@/actions/conversation.actions";
import { MessageSquare, RefreshCw, X } from "lucide-react";

interface UnifiedInboxContainerProps {
  initialConversations: ConversationSummary[];
  initialSelectedId?: string | null;
  initialDetails?: ConversationDetails | null;
  canCreateOrder?: boolean;
}

export function UnifiedInboxContainer({
  initialConversations,
  initialSelectedId = null,
  initialDetails = null,
  canCreateOrder = true,
}: UnifiedInboxContainerProps) {
  const [conversations, setConversations] = useState<ConversationSummary[]>(initialConversations);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelectedId || (initialConversations[0]?.id ?? null)
  );
  const [activeDetails, setActiveDetails] = useState<ConversationDetails | null>(initialDetails);
  const [channelFilter, setChannelFilter] = useState<"ALL" | "WHATSAPP" | "INSTAGRAM">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [isMobileThreadOpen, setIsMobileThreadOpen] = useState(false);
  const [isCustomerPanelOpen, setIsCustomerPanelOpen] = useState(false);
  const [isCreateOrderOpen, setIsCreateOrderOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [isSyncing, setIsSyncing] = useState(false);

  // Load conversation details when selectedId changes (if not already loaded)
  useEffect(() => {
    if (!selectedId) {
      Promise.resolve().then(() => setActiveDetails(null));
      return;
    }

    if (activeDetails && activeDetails.id === selectedId) {
      return;
    }

    startTransition(async () => {
      try {
        const res = await getConversationDetailsAction(selectedId);
        if (res.success && res.data) {
          setActiveDetails(res.data as any);
          // Mark conversation as read
          await markConversationAsReadAction(selectedId);
          // Update unread count locally in list
          setConversations((prev) =>
            prev.map((c) => (c.id === selectedId ? { ...c, unreadCount: 0 } : c))
          );
        }
      } catch (err) {
        console.error("Failed to load conversation details:", err);
      }
    });
  }, [selectedId]);

  // Filter conversations
  const filteredConversations = conversations.filter((c) => {
    if (channelFilter !== "ALL" && c.channel !== channelFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = c.customer?.fullName?.toLowerCase().includes(q);
      const matchSender = c.senderName?.toLowerCase().includes(q);
      const matchIdent = c.senderIdentifier?.toLowerCase().includes(q);
      const matchMsg = c.lastMessagePreview?.toLowerCase().includes(q);
      if (!matchName && !matchSender && !matchIdent && !matchMsg) return false;
    }
    return true;
  });

  const handleSync = async () => {
    setIsSyncing(true);
    try {
      const res = await syncInstagramConversationsAction();
      if (res.success) {
        const listRes = await getConversationsAction({
          channel: channelFilter === "ALL" ? undefined : (channelFilter as any),
        });
        if (listRes.success && listRes.data) {
          setConversations(listRes.data.items as any);
        }
      } else {
        alert(res.error || "Failed to sync conversations");
      }
    } catch (err: any) {
      alert(err.message || "Sync failed");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSelectConversation = (id: string) => {
    setSelectedId(id);
    setIsMobileThreadOpen(true);
  };

  const handleSendMessage = async (text: string) => {
    if (!selectedId) return;
    const res = await sendMessageAction(selectedId, text);
    if (!res.success) {
      throw new Error(res.error || "Failed to send message");
    }

    // Refresh conversation details and list preview
    const detailRes = await getConversationDetailsAction(selectedId);
    if (detailRes.success && detailRes.data) {
      setActiveDetails(detailRes.data as any);
      setConversations((prev) =>
        prev.map((c) =>
          c.id === selectedId
            ? {
                ...c,
                lastMessagePreview: text,
                lastMessageAt: new Date(),
                status: "WAITING_FOR_CUSTOMER",
              }
            : c
        )
      );
    }
  };

  const handleStatusChange = async (newStatus: ConversationDetails["status"]) => {
    if (!selectedId) return;
    const res = await updateConversationStatusAction(selectedId, newStatus);
    if (!res.success) {
      alert(res.error || "Failed to update status");
      return;
    }

    if (activeDetails) {
      setActiveDetails({ ...activeDetails, status: newStatus });
    }
    setConversations((prev) =>
      prev.map((c) => (c.id === selectedId ? { ...c, status: newStatus } : c))
    );
  };

  const handleOrderCreated = async (newOrder: any) => {
    setIsCreateOrderOpen(false);
    if (!selectedId) return;

    // Refresh conversation details to show newly linked order and auto-posted order notification
    const res = await getConversationDetailsAction(selectedId);
    if (res.success && res.data) {
      setActiveDetails(res.data as any);
    }
  };

  return (
    <div className="flex h-[calc(100vh-100px)] min-h-[600px] bg-white rounded-2xl border border-[#EAE4DC] shadow-sm overflow-hidden">
      {/* PANEL 1: Conversation List (Left Column) */}
      <div
        className={`w-full lg:w-80 xl:w-96 shrink-0 h-full ${
          isMobileThreadOpen ? "hidden lg:flex flex-col" : "flex flex-col"
        }`}
      >
        <ConversationList
          conversations={filteredConversations}
          selectedId={selectedId}
          onSelect={handleSelectConversation}
          channelFilter={channelFilter}
          onChannelFilterChange={setChannelFilter}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSync={handleSync}
          isSyncing={isSyncing}
        />
      </div>

      {/* PANEL 2: Chat Thread (Middle Column) */}
      <div
        className={`flex-1 h-full min-w-0 ${
          !isMobileThreadOpen ? "hidden lg:flex flex-col" : "flex flex-col"
        }`}
      >
        {activeDetails ? (
          <ChatThread
            conversation={activeDetails}
            onSendMessage={handleSendMessage}
            onStatusChange={handleStatusChange}
            onToggleCustomerPanel={() => setIsCustomerPanelOpen(!isCustomerPanelOpen)}
            isCustomerPanelOpen={isCustomerPanelOpen}
            onBackToList={() => setIsMobileThreadOpen(false)}
            onCreateOrderClick={() => setIsCreateOrderOpen(true)}
            canCreateOrder={canCreateOrder}
          />
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 bg-[#FAF8F5]">
            <div className="w-14 h-14 rounded-full bg-white border border-[#EAE4DC] flex items-center justify-center text-[#B38B45] mb-3 shadow-xs">
              <MessageSquare className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-[#202321]">Select a conversation</h3>
            <p className="text-xs text-[#777] max-w-sm mt-1">
              Choose an active WhatsApp or Instagram conversation from the left to read messages, reply, or create an order.
            </p>
          </div>
        )}
      </div>

      {/* PANEL 3: Customer Details & Linked Orders (Right Column) */}
      {/* Expandable / Collapsible mode across all screens */}
      {activeDetails && isCustomerPanelOpen && (
        <div className="fixed inset-y-0 right-0 z-50 w-80 sm:w-96 bg-white shadow-2xl lg:static lg:w-80 xl:w-96 lg:shadow-none flex flex-col shrink-0 h-full transition-all duration-200 border-l border-[#EAE4DC]">
          {/* Header with Collapse button */}
          <div className="p-3 border-b border-[#EAE4DC] flex items-center justify-between bg-[#FAF8F5]">
            <span className="font-bold text-xs text-[#202321]">Customer & Order Profile</span>
            <button
              onClick={() => setIsCustomerPanelOpen(false)}
              className="p-1 rounded-lg text-[#666] hover:text-[#202321] hover:bg-white transition"
              title="Collapse Panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            <CustomerOrderPanel
              conversation={activeDetails}
              onOrderCreated={handleOrderCreated}
              canCreateOrder={canCreateOrder}
            />
          </div>
        </div>
      )}

      {/* Backdrop for customer panel on mobile */}
      {isCustomerPanelOpen && (
        <div
          onClick={() => setIsCustomerPanelOpen(false)}
          className="fixed inset-0 bg-black/40 z-40 lg:hidden"
        />
      )}

      {/* Standalone Create Order Modal */}
      {isCreateOrderOpen && activeDetails && (
        <CreateOrderModal
          conversationId={activeDetails.id}
          customerId={activeDetails.customerId || activeDetails.customer?.id || ""}
          customerName={activeDetails.customer?.fullName || activeDetails.senderName || ""}
          customerPhone={
            activeDetails.customer?.phone?.startsWith("ig_")
              ? ""
              : activeDetails.customer?.phone || activeDetails.senderIdentifier || ""
          }
          channel={activeDetails.channel}
          savedAddress={activeDetails.customer?.addresses?.[0]}
          onClose={() => setIsCreateOrderOpen(false)}
          onSuccess={handleOrderCreated}
        />
      )}
    </div>
  );
}
