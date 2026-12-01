"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  User,
  Phone,
  MessageSquare,
  Camera,
  MapPin,
  ShoppingBag,
  Plus,
  ExternalLink,
  CreditCard,
  Clock,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { CreateOrderModal } from "./create-order-modal";

interface CustomerOrderPanelProps {
  conversation: any;
  onOrderCreated?: (order: any) => void;
  canCreateOrder?: boolean;
}

export function CustomerOrderPanel({
  conversation,
  onOrderCreated,
}: CustomerOrderPanelProps) {
  const [createOrderOpen, setCreateOrderOpen] = useState(false);

  const customer = conversation.customer;
  const isInstagram = conversation.channel === "INSTAGRAM";
  const displayName = customer?.fullName || conversation.senderName || "Inquirer";
  const verifiedPhone =
    customer?.phone && !customer.phone.startsWith("ig_")
      ? customer.phone
      : customer?.whatsappNumber || null;

  const defaultAddress = customer?.addresses?.[0];

  return (
    <div className="w-full h-full flex flex-col bg-white border-l border-[#EAE4DC] overflow-y-auto text-xs scrollbar-thin">
      {/* Top Customer Header Card */}
      <div className="p-4 border-b border-[#EAE4DC] bg-[#FAF8F5] space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#B38B45]">
            Customer Profile
          </span>
          <span
            className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
              isInstagram
                ? "bg-pink-50 text-pink-700 border border-pink-200"
                : "bg-emerald-50 text-emerald-700 border border-emerald-200"
            }`}
          >
            {isInstagram ? <Camera className="w-3 h-3" /> : <MessageSquare className="w-3 h-3" />}
            <span>{isInstagram ? "Instagram" : "WhatsApp"}</span>
          </span>
        </div>

        {/* Avatar & Name */}
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-[#FAF4E7] text-[#B38B45] border border-[#EFE7D5] flex items-center justify-center font-bold text-sm shrink-0">
            {displayName.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h4 className="font-semibold text-sm text-[#202321] truncate" title={displayName}>
              {displayName}
            </h4>
            {verifiedPhone && (
              <div className="text-[11px] font-mono text-[#666] flex items-center gap-1 mt-0.5">
                <Phone className="w-3 h-3 text-[#999]" />
                <span>{verifiedPhone}</span>
              </div>
            )}
            {customer?.instagramUsername && (
              <div className="text-[11px] font-mono text-pink-600 flex items-center gap-1 mt-0.5">
                <Camera className="w-3 h-3" />
                <span>@{customer.instagramUsername}</span>
              </div>
            )}
          </div>
        </div>

        {/* Create Order Quick Action Button */}
        <button
          type="button"
          onClick={() => setCreateOrderOpen(true)}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-[#202321] hover:bg-[#333] text-white font-semibold rounded-xl shadow-xs transition-colors"
        >
          <Plus className="w-3.5 h-3.5 text-[#B38B45]" />
          <span>Create Order from Conversation</span>
        </button>
      </div>

      {/* Customer Key Metrics */}
      <div className="grid grid-cols-2 p-3 gap-2 border-b border-[#EAE4DC] bg-white text-center">
        <div className="p-2 bg-[#FAF8F5] rounded-xl border border-[#EAE4DC]">
          <span className="text-[10px] text-[#888] uppercase block">Lifetime Value</span>
          <span className="font-bold font-mono text-xs text-[#202321]">
            {formatCurrency(customer?.lifetimeValue || 0)}
          </span>
        </div>
        <div className="p-2 bg-[#FAF8F5] rounded-xl border border-[#EAE4DC]">
          <span className="text-[10px] text-[#888] uppercase block">Total Orders</span>
          <span className="font-bold font-mono text-xs text-[#202321]">
            {customer?.totalOrders || 0}
          </span>
        </div>
      </div>

      {/* Linked Orders Section */}
      <div className="p-4 space-y-2.5 flex-1 border-b border-[#EAE4DC]">
        <div className="flex items-center justify-between">
          <span className="font-bold text-xs text-[#202321] flex items-center gap-1.5">
            <ShoppingBag className="w-3.5 h-3.5 text-[#B38B45]" />
            <span>Orders Linked to this Chat ({(conversation.orders?.length || 0)})</span>
          </span>
        </div>

        {((conversation.orders?.length || 0) > 0) ? (
          <div className="space-y-2">
            {(conversation.orders || []).map((order: any) => (
              <div
                key={order.id}
                className="p-2.5 bg-[#FAF8F5] rounded-xl border border-[#EAE4DC] space-y-1 hover:border-[#D0C7B8] transition-colors"
              >
                <div className="flex items-center justify-between">
                  <Link
                    href={`/orders/${order.id}`}
                    className="font-mono font-bold text-xs text-[#202321] hover:text-[#B38B45] inline-flex items-center gap-1"
                  >
                    <span>{order.orderNumber}</span>
                    <ExternalLink className="w-3 h-3 text-[#999]" />
                  </Link>
                  <span className="font-mono font-bold text-[#202321]">
                    {formatCurrency(Number(order.totalAmount))}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#777]">
                  <span className="capitalize">
                    Status: <strong className="text-[#202321]">{order.status.toLowerCase()}</strong>
                  </span>
                  <span
                    className={`px-1.5 py-0.2 rounded text-[10px] font-semibold ${
                      order.paymentStatus === "PAID"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {order.paymentStatus}
                  </span>
                </div>

                <div className="text-[10px] text-[#888]">
                  Created {formatDate(order.createdAt)}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#EAE4DC] text-center text-[#888] text-[11px]">
            No sales converted from this thread yet. Inquiries remain non-commercial until staff clicks Create Order.
          </div>
        )}
      </div>

      {/* Saved Delivery Address Snapshot */}
      <div className="p-4 space-y-2">
        <span className="font-bold text-xs text-[#202321] flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-[#B38B45]" />
          <span>Verified Delivery Address</span>
        </span>

        {defaultAddress ? (
          <div className="p-2.5 bg-[#FAF8F5] rounded-xl border border-[#EAE4DC] text-[11px] text-[#555] space-y-0.5">
            <div className="font-semibold text-[#202321]">{defaultAddress.recipientName}</div>
            <div>{defaultAddress.line1}</div>
            {defaultAddress.line2 && <div>{defaultAddress.line2}</div>}
            <div>
              {defaultAddress.city}, {defaultAddress.state} - {defaultAddress.pincode}
            </div>
            <div className="font-mono text-[#777] mt-1">Phone: {defaultAddress.phone}</div>
          </div>
        ) : (
          <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#EAE4DC] text-center text-[#888] text-[11px]">
            {isInstagram
              ? "Instagram handles do not provide physical addresses. Collect delivery details when creating order."
              : "No saved address recorded for this customer."}
          </div>
        )}
      </div>

      {/* Modal: Create Order */}
      {createOrderOpen && (
        <CreateOrderModal
          conversationId={conversation.id}
          customerId={customer?.id || conversation.customerId || ""}
          customerName={displayName}
          customerPhone={verifiedPhone}
          channel={conversation.channel}
          savedAddress={defaultAddress}
          onClose={() => setCreateOrderOpen(false)}
          onSuccess={(newOrder) => {
            onOrderCreated?.(newOrder);
          }}
        />
      )}
    </div>
  );
}
