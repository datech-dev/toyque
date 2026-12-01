"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Send,
  Clock,
  AlertTriangle,
  Check,
  CheckCheck,
  Paperclip,
  Image as ImageIcon,
  FileText,
  User,
  ShoppingBag,
  ExternalLink,
  ChevronDown,
  Info,
  Sparkles,
  Phone,
  ArrowLeft,
  X,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import Link from "next/link";

export interface MessageItem {
  id: string;
  conversationId: string;
  direction: "INBOUND" | "OUTBOUND";
  content?: string | null;
  messageType: string;
  status: "PENDING" | "SENT" | "DELIVERED" | "READ" | "FAILED";
  createdAt: string | Date;
  attachments?: Array<{
    id: string;
    mediaType: string;
    url: string;
    filename?: string | null;
  }>;
}

export interface ConversationDetails {
  id: string;
  channel: "WHATSAPP" | "INSTAGRAM";
  status: "OPEN" | "WAITING_FOR_CUSTOMER" | "WAITING_FOR_STAFF" | "RESOLVED" | "ARCHIVED";
  subject?: string | null;
  senderName?: string | null;
  senderIdentifier?: string | null;
  customerId?: string | null;
  customer?: {
    id: string;
    fullName: string;
    phone: string;
    whatsappNumber?: string | null;
    instagramUsername?: string | null;
    totalOrders: number;
    lifetimeValue: any;
    addresses?: any[];
  } | null;
  orders?: any[];
  messages: MessageItem[];
}

interface ChatThreadProps {
  conversation: ConversationDetails;
  onSendMessage: (text: string) => Promise<void>;
  onStatusChange?: (status: ConversationDetails["status"]) => Promise<void>;
  onToggleCustomerPanel?: () => void;
  isCustomerPanelOpen?: boolean;
  onBackToList?: () => void;
  onCreateOrderClick?: () => void;
  canCreateOrder?: boolean;
}

export function ChatThread({
  conversation,
  onSendMessage,
  onStatusChange,
  onToggleCustomerPanel,
  isCustomerPanelOpen = false,
  onBackToList,
  onCreateOrderClick,
  canCreateOrder = true,
}: ChatThreadProps) {
  const [inputText, setInputText] = useState("");
  const [isSending, setIsSending] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation.messages]);

  // Compute 24-hr Meta messaging window status
  const lastInbound = [...conversation.messages]
    .reverse()
    .find((m) => m.direction === "INBOUND");

  const now = new Date();
  let isWindowExpired = false;
  let remainingHours = 0;
  let remainingMinutes = 0;

  if (!lastInbound) {
    isWindowExpired = true;
  } else {
    const lastInboundTime = new Date(lastInbound.createdAt).getTime();
    const elapsedMs = now.getTime() - lastInboundTime;
    const windowMs = 24 * 60 * 60 * 1000;
    if (elapsedMs > windowMs) {
      isWindowExpired = true;
    } else {
      const remainingMs = windowMs - elapsedMs;
      remainingHours = Math.floor(remainingMs / (1000 * 60 * 60));
      remainingMinutes = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));
    }
  }

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim() || isSending) return;

    try {
      setIsSending(true);
      await onSendMessage(inputText.trim());
      setInputText("");
    } catch (err: any) {
      alert(err.message || "Failed to send message");
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const applyTemplate = (text: string) => {
    setInputText(text);
  };

  const isWhatsApp = conversation.channel === "WHATSAPP";
  const contactName =
    conversation.customer?.fullName ||
    conversation.senderName ||
    (isWhatsApp ? conversation.senderIdentifier : `@${conversation.senderIdentifier}`);

  return (
    <div className="flex flex-col h-full bg-[#FAF8F5] relative">
      {/* 1. Thread Header */}
      <div className="px-4 py-3 bg-white border-b border-[#EAE4DC] flex items-center justify-between shrink-0 shadow-sm z-10">
        <div className="flex items-center gap-3">
          {onBackToList && (
            <button
              onClick={onBackToList}
              className="lg:hidden p-1.5 -ml-1 text-[#666] hover:text-[#202321] rounded-lg hover:bg-[#F3EBD8]"
              title="Back to conversation list"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}

          {/* Channel Avatar */}
          <div className="relative">
            <div className="w-10 h-10 rounded-full bg-[#F3EBD8] border border-[#EAE4DC] flex items-center justify-center font-bold text-[#B38B45]">
              {contactName?.charAt(0)?.toUpperCase() || "C"}
            </div>
            <div
              className={`absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border-2 border-white flex items-center justify-center text-[9px] ${
                isWhatsApp ? "bg-[#25D366] text-white" : "bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white"
              }`}
            >
              {isWhatsApp ? "W" : "I"}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-[#202321] text-sm md:text-base leading-tight">
                {contactName}
              </h2>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase tracking-wider ${
                  isWhatsApp
                    ? "bg-[#E6F8ED] text-[#1E7E34] border border-[#C3E8D1]"
                    : "bg-[#FDF0F6] text-[#A01B5E] border border-[#F8D2E4]"
                }`}
              >
                {conversation.channel}
              </span>
            </div>
            <div className="text-xs text-[#777] flex items-center gap-2 mt-0.5">
              <span>{conversation.senderIdentifier}</span>
              {conversation.customer && (
                <span className="text-[11px] text-[#B38B45] font-medium flex items-center gap-1">
                  • {conversation.customer.totalOrders} previous orders
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Quick Create Order Button in Header */}
          {canCreateOrder && onCreateOrderClick && (
            <button
              onClick={onCreateOrderClick}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-[#202321] hover:bg-[#343835] text-white text-xs font-semibold rounded-lg shadow-sm transition"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#B38B45]" />
              <span>Create Order</span>
            </button>
          )}

          {/* Toggle Customer Info Panel (Expand / Collapse) */}
          {onToggleCustomerPanel && (
            <button
              onClick={onToggleCustomerPanel}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition ${
                isCustomerPanelOpen
                  ? "bg-[#FAF4E7] border-[#B38B45] text-[#8A5F13]"
                  : "bg-white border-[#EAE4DC] text-[#666] hover:text-[#202321] hover:bg-[#F3EBD8]"
              }`}
              title={isCustomerPanelOpen ? "Collapse Customer Details" : "Expand Customer Details"}
            >
              <User className="w-3.5 h-3.5 text-[#B38B45]" />
              <span className="hidden sm:inline">{isCustomerPanelOpen ? "Hide Profile" : "Customer Profile"}</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Meta 24-Hour Messaging Window Notice */}
      <div className="shrink-0 px-4 py-2 border-b border-[#EAE4DC] text-xs">
        {isWindowExpired ? (
          <div className="bg-[#FFF4E5] border border-[#FAD7A0] rounded-xl p-2.5 flex items-start gap-2.5 text-[#8A5300]">
            <AlertTriangle className="w-4 h-4 shrink-0 text-[#D97706] mt-0.5" />
            <div className="leading-snug">
              <span className="font-bold">Meta 24-Hour Messaging Window Expired.</span>{" "}
              <span>
                Standard free-form replies cannot be delivered outside the 24-hour window per Meta policies. Select an
                approved Meta Message Template below or wait for {contactName} to reply first.
              </span>
            </div>
          </div>
        ) : (
          <div className="bg-[#F0FDF4] border border-[#BBF7D0] rounded-xl px-3 py-1.5 flex items-center justify-between text-[#15803D]">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-medium">
                Active 24-Hour Care Window: {remainingHours}h {remainingMinutes}m remaining for free-form replies.
              </span>
            </div>
            <span className="text-[11px] text-[#166534] font-mono">Meta Graph v21.0</span>
          </div>
        )}
      </div>

      {/* 3. Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {conversation.messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-[#888]">
            <div className="w-12 h-12 rounded-full bg-white border border-[#EAE4DC] flex items-center justify-center mb-3 text-[#B38B45]">
              <Sparkles className="w-6 h-6" />
            </div>
            <p className="font-semibold text-sm text-[#202321]">No messages in this conversation yet</p>
            <p className="text-xs text-[#777] max-w-xs mt-1">
              Send a greeting or product inquiry update to begin the conversation.
            </p>
          </div>
        ) : (
          conversation.messages.map((msg) => {
            const isOutbound = msg.direction === "OUTBOUND";
            const isSystemOrder = msg.content?.includes("Order #ORD-");

            if (isSystemOrder) {
              return (
                <div key={msg.id} className="flex justify-center my-3">
                  <div className="bg-[#FAF4E7] border border-[#E5CE9F] rounded-2xl px-4 py-2.5 shadow-sm text-center max-w-md">
                    <div className="flex items-center justify-center gap-2 text-xs font-bold text-[#8A5F13]">
                      <ShoppingBag className="w-4 h-4 text-[#B38B45]" />
                      <span>{msg.content}</span>
                    </div>
                    <div className="text-[10px] text-[#A67C2E] mt-1 font-mono" suppressHydrationWarning>
                      {String(new Date(msg.createdAt).getHours()).padStart(2, "0")}:
                      {String(new Date(msg.createdAt).getMinutes()).padStart(2, "0")}
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isOutbound ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[80%] md:max-w-[70%] rounded-2xl px-4 py-2.5 shadow-sm text-sm leading-relaxed ${
                    isOutbound
                      ? "bg-[#202321] text-white rounded-br-xs"
                      : "bg-white text-[#202321] border border-[#EAE4DC] rounded-bl-xs"
                  }`}
                >
                  {/* Attachments */}
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="mb-2 space-y-2">
                      {msg.attachments.map((att: any) => {
                        const isImage =
                          att.type === "image" ||
                          att.mediaType?.startsWith("image") ||
                          att.mimeType?.startsWith("image") ||
                          att.url?.includes("fbsbx.com") ||
                          att.url?.includes("cdninstagram.com");
                        const isVideo =
                          att.type === "video" ||
                          att.mediaType?.startsWith("video") ||
                          att.mimeType?.startsWith("video");

                        return (
                          <div key={att.id} className="rounded-xl overflow-hidden border border-black/10 bg-black/5">
                            {isImage && att.url ? (
                              <img
                                src={att.url}
                                alt="Shared Photo / Story"
                                className="max-h-64 max-w-full rounded-xl object-contain cursor-pointer hover:opacity-95 transition"
                              />
                            ) : isVideo && att.url ? (
                              <video
                                src={att.url}
                                controls
                                className="max-h-64 max-w-full rounded-xl"
                              />
                            ) : (
                              <a
                                href={att.url}
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center gap-2 p-2.5 bg-black/10 rounded-xl text-xs font-semibold"
                              >
                                <FileText className="w-4 h-4" />
                                <span>{att.filename || "View Shared Media"}</span>
                              </a>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Message Content & Shared Post / Reel Card */}
                  {msg.content?.includes("Shared Instagram Reel / Post") ? (
                    <div className="flex items-center gap-2.5 p-2 bg-white/10 rounded-xl border border-white/20 text-xs font-medium my-1">
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] flex items-center justify-center text-white shrink-0 shadow-xs">
                        <ImageIcon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-xs">Shared Instagram Reel / Post</div>
                        <div className="text-[10px] opacity-80 truncate">Shared directly from Instagram app</div>
                      </div>
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                  )}

                  {/* Message Meta (Time & Status) */}
                  <div
                    className={`flex items-center justify-end gap-1 text-[10px] mt-1 ${
                      isOutbound ? "text-[#C5B494]" : "text-[#999]"
                    }`}
                  >
                    <span suppressHydrationWarning>
                      {String(new Date(msg.createdAt).getHours()).padStart(2, "0")}:
                      {String(new Date(msg.createdAt).getMinutes()).padStart(2, "0")}
                    </span>
                    {isOutbound && (
                      <span>
                        {msg.status === "READ" ? (
                          <CheckCheck className="w-3.5 h-3.5 text-[#60A5FA]" />
                        ) : msg.status === "DELIVERED" ? (
                          <CheckCheck className="w-3.5 h-3.5 text-current" />
                        ) : msg.status === "SENT" ? (
                          <Check className="w-3.5 h-3.5 text-current" />
                        ) : (
                          <Clock className="w-3 h-3 text-current" />
                        )}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* 4. Quick Response Templates Toolbar */}
      <div className="px-4 py-2 bg-white border-t border-[#EAE4DC] shrink-0">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          <span className="text-[11px] font-bold text-[#888] shrink-0 uppercase tracking-wider flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-[#B38B45]" />
            <span>Templates:</span>
          </span>
          <button
            type="button"
            onClick={() =>
              applyTemplate(
                `Namaste! Thank you for reaching out to Ruha Aura. How may I assist you with our handcrafted jewellery and hair accessories today?`
              )
            }
            className="px-2.5 py-1 bg-[#FAF8F5] hover:bg-[#F3EBD8] border border-[#EAE4DC] rounded-lg text-[#202321] shrink-0 transition"
          >
            👋 Greeting
          </button>
          <button
            type="button"
            onClick={() =>
              applyTemplate(
                `Thank you for confirming your order! Our studio is preparing your pieces with high-grade packaging. We will share your dispatch tracking number shortly.`
              )
            }
            className="px-2.5 py-1 bg-[#FAF8F5] hover:bg-[#F3EBD8] border border-[#EAE4DC] rounded-lg text-[#202321] shrink-0 transition"
          >
            📦 Order Status
          </button>
          <button
            type="button"
            onClick={() =>
              applyTemplate(
                `Please find our official UPI payment details. Once transferred, kindly share the UTR reference number so we can link it to your order.`
              )
            }
            className="px-2.5 py-1 bg-[#FAF8F5] hover:bg-[#F3EBD8] border border-[#EAE4DC] rounded-lg text-[#202321] shrink-0 transition"
          >
            💳 UPI Payment Link
          </button>
          <button
            type="button"
            onClick={() =>
              applyTemplate(
                `We offer express door delivery across India (3-5 business days). Standard shipping is free on orders above ₹999.`
              )
            }
            className="px-2.5 py-1 bg-[#FAF8F5] hover:bg-[#F3EBD8] border border-[#EAE4DC] rounded-lg text-[#202321] shrink-0 transition"
          >
            📍 Shipping Info
          </button>
        </div>
      </div>

      {/* 5. Reply Input Box */}
      <form onSubmit={handleSend} className="p-4 bg-white border-t border-[#EAE4DC] shrink-0">
        <div className="relative flex items-end gap-2 bg-[#FAF8F5] border border-[#EAE4DC] rounded-2xl p-2 focus-within:border-[#B38B45] focus-within:ring-1 focus-within:ring-[#B38B45] transition">
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              isWindowExpired
                ? "Type a Meta-approved template message (or choose from templates above)..."
                : "Type your reply... (Press Enter to send, Shift+Enter for newline)"
            }
            rows={2}
            className="flex-1 bg-transparent border-0 resize-none text-sm text-[#202321] placeholder-[#999] focus:outline-none p-1.5"
          />

          <button
            type="submit"
            disabled={!inputText.trim() || isSending}
            className="px-4 py-2 bg-[#202321] text-white hover:bg-[#343835] disabled:opacity-40 disabled:cursor-not-allowed rounded-xl font-semibold text-xs flex items-center gap-1.5 shadow-sm transition"
          >
            {isSending ? (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <span>Send</span>
                <Send className="w-3.5 h-3.5 text-[#B38B45]" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
