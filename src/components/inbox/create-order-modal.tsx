"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  X,
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  CreditCard,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Package,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import {
  searchVariantsForOrderAction,
  createOrderFromConversationAction,
} from "@/actions/conversation.actions";
import { toast } from "sonner";

interface VariantSearchItem {
  variantId: string;
  sku: string;
  barcode: string | null;
  variantName: string;
  productName: string;
  categoryName: string;
  sellingPrice: number;
  availableQuantity: number;
  imageUrl: string | null;
}

interface OrderLineItem {
  variantId: string;
  sku: string;
  productName: string;
  variantName: string;
  price: number;
  quantity: number;
  availableStock: number;
  imageUrl: string | null;
}

interface CreateOrderModalProps {
  conversationId: string;
  customerId: string;
  customerName: string;
  customerPhone?: string | null;
  channel: "WHATSAPP" | "INSTAGRAM";
  savedAddress?: {
    recipientName?: string;
    phone?: string;
    line1?: string;
    line2?: string | null;
    city?: string;
    state?: string;
    pincode?: string;
  } | null;
  onClose: () => void;
  onSuccess: (order: any) => void;
}

export function CreateOrderModal({
  conversationId,
  customerId,
  customerName,
  customerPhone,
  channel,
  savedAddress,
  onClose,
  onSuccess,
}: CreateOrderModalProps) {
  // Product search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<VariantSearchItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Order items state
  const [lineItems, setLineItems] = useState<OrderLineItem[]>([]);

  // Shipping address state
  const [recipientName, setRecipientName] = useState(
    savedAddress?.recipientName || (channel === "WHATSAPP" ? customerName : "")
  );
  const [phone, setPhone] = useState(
    savedAddress?.phone || (customerPhone && !customerPhone.startsWith("ig_") ? customerPhone : "")
  );
  const [line1, setLine1] = useState(savedAddress?.line1 || "");
  const [line2, setLine2] = useState(savedAddress?.line2 || "");
  const [city, setCity] = useState(savedAddress?.city || "Chennai");
  const [state, setState] = useState(savedAddress?.state || "Tamil Nadu");
  const [pincode, setPincode] = useState(savedAddress?.pincode || "");

  // Tender & fees state
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [shippingAmount, setShippingAmount] = useState<number>(0);
  const [paymentMode, setPaymentMode] = useState<"COD" | "ONLINE">("COD");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Search products
  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const res = await searchVariantsForOrderAction(query);
      if (res.success && res.variants) {
        setSearchResults(res.variants);
      }
    } catch {
      toast.error("Failed to search catalog");
    } finally {
      setIsSearching(false);
    }
  };

  // Add item to line items
  const addItem = (v: VariantSearchItem) => {
    setLineItems((prev) => {
      const existing = prev.find((i) => i.variantId === v.variantId);
      if (existing) {
        return prev.map((i) =>
          i.variantId === v.variantId
            ? { ...i, quantity: Math.min(i.availableStock, i.quantity + 1) }
            : i
        );
      }
      return [
        ...prev,
        {
          variantId: v.variantId,
          sku: v.sku,
          productName: v.productName,
          variantName: v.variantName,
          price: v.sellingPrice,
          quantity: 1,
          availableStock: v.availableQuantity,
          imageUrl: v.imageUrl,
        },
      ];
    });
  };

  const updateQuantity = (variantId: string, delta: number) => {
    setLineItems((prev) =>
      prev
        .map((i) => {
          if (i.variantId === variantId) {
            const next = i.quantity + delta;
            return next > 0 ? { ...i, quantity: Math.min(i.availableStock, next) } : null;
          }
          return i;
        })
        .filter(Boolean) as OrderLineItem[]
    );
  };

  const removeItem = (variantId: string) => {
    setLineItems((prev) => prev.filter((i) => i.variantId !== variantId));
  };

  // Financial calculations
  const subtotal = lineItems.reduce((acc, i) => acc + i.price * i.quantity, 0);
  const grandTotal = Math.max(0, subtotal - discountAmount + shippingAmount);

  // Submit order creation
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (lineItems.length === 0) {
      toast.error("Please add at least one product to the order.");
      return;
    }

    if (!recipientName.trim()) {
      toast.error("Recipient name is required.");
      return;
    }

    if (!phone.trim() || phone.startsWith("ig_")) {
      toast.error("A valid contact phone number is required for shipping.");
      return;
    }

    if (!line1.trim() || !pincode.trim()) {
      toast.error("Delivery address line 1 and PIN code are required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createOrderFromConversationAction({
        conversationId,
        customerId,
        items: lineItems.map((i) => ({
          variantId: i.variantId,
          quantity: i.quantity,
        })),
        shippingAddress: {
          recipientName: recipientName.trim(),
          phone: phone.trim(),
          line1: line1.trim(),
          line2: line2.trim() || null,
          city: city.trim(),
          state: state.trim(),
          pincode: pincode.trim(),
        },
        discountAmount,
        shippingAmount,
        isCod: paymentMode === "COD",
      });

      if (res.success && res.order) {
        toast.success(`Order #${res.order.orderNumber} created successfully!`);
        onSuccess(res.order);
        onClose();
      } else {
        toast.error(res.error || "Failed to create order");
      }
    } catch (err: any) {
      toast.error(err.message || "Error creating order");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-2xl border border-[#EAE4DC] shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-slide-up-fade">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#EAE4DC] flex items-center justify-between bg-[#FAF8F5]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#FAF4E7] text-[#B38B45] border border-[#EFE7D5] flex items-center justify-center font-bold">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-heading font-semibold text-sm text-[#202321]">
                Create Order from Conversation
              </h3>
              <p className="text-[11px] text-[#777]">
                Customer: <strong>{customerName}</strong> ({channel === "WHATSAPP" ? "WhatsApp Concierge" : "Instagram DM"})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#666] hover:bg-[#FAF4E7] hover:text-[#202321] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto flex-1 space-y-4 text-xs">
          {/* Section 1: Product Selection */}
          <div className="space-y-2">
            <label className="font-semibold text-[#202321] flex items-center justify-between">
              <span>1. Add Finished Goods to Order</span>
              <span className="text-[11px] text-[#888] font-normal">Live retail stock</span>
            </label>

            {/* Catalog search input */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#888] pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Search products by name, variant, or SKU..."
                className="w-full pl-9 pr-4 py-2 bg-[#FAF8F5] border border-[#EAE4DC] rounded-xl text-xs text-[#202321] outline-none focus:ring-1 focus:ring-[#B38B45]"
              />
            </div>

            {/* Search Results Dropdown List */}
            {searchResults.length > 0 && (
              <div className="max-h-48 overflow-y-auto border border-[#EAE4DC] rounded-xl bg-white shadow-md divide-y divide-[#EAE4DC]/60">
                {searchResults.map((v) => (
                  <div
                    key={v.variantId}
                    className="p-2.5 flex items-center justify-between hover:bg-[#FAF6EE] transition-colors gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="relative w-8 h-8 rounded bg-[#FAF8F5] border border-[#EAE4DC] overflow-hidden shrink-0 flex items-center justify-center">
                        {v.imageUrl ? (
                          <Image
                            src={v.imageUrl}
                            alt={v.productName}
                            fill
                            className="object-contain p-0.5"
                          />
                        ) : (
                          <Package className="w-3.5 h-3.5 text-[#AAA]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-[#202321] truncate">
                          {v.productName}
                        </div>
                        <div className="text-[10px] text-[#777] font-mono">
                          {v.variantName} • {v.sku} • Stock: {v.availableQuantity}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-bold font-mono text-[#202321]">
                        {formatCurrency(v.sellingPrice)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          addItem(v);
                          setSearchResults([]);
                          setSearchQuery("");
                        }}
                        disabled={v.availableQuantity <= 0}
                        className="px-2 py-1 bg-[#202321] text-white hover:bg-[#333] rounded-lg text-[11px] font-semibold transition-colors disabled:opacity-40"
                      >
                        {v.availableQuantity <= 0 ? "Out of Stock" : "Add"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Selected Line Items Table */}
            {lineItems.length > 0 ? (
              <div className="border border-[#EAE4DC] rounded-xl overflow-hidden mt-2 bg-[#FAF8F5]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF4E7]/60 text-[#555] border-b border-[#EAE4DC] font-medium text-[11px]">
                    <tr>
                      <th className="p-2">Item</th>
                      <th className="p-2 text-right">Price</th>
                      <th className="p-2 text-center w-24">Qty</th>
                      <th className="p-2 text-right">Total</th>
                      <th className="p-2 w-8"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE4DC]/60 bg-white">
                    {lineItems.map((item) => (
                      <tr key={item.variantId}>
                        <td className="p-2">
                          <div className="font-semibold text-[#202321] truncate max-w-[180px]">
                            {item.productName}
                          </div>
                          <div className="text-[10px] text-[#888] font-mono">
                            {item.variantName} ({item.sku})
                          </div>
                        </td>
                        <td className="p-2 text-right font-mono text-[#202321]">
                          {formatCurrency(item.price)}
                        </td>
                        <td className="p-2 text-center">
                          <div className="inline-flex items-center rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.variantId, -1)}
                              className="p-1 hover:bg-[#FAF4E7] text-[#666]"
                            >
                              <Minus className="w-2.5 h-2.5" />
                            </button>
                            <span className="w-7 text-center font-semibold text-[#202321]">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.variantId, 1)}
                              disabled={item.quantity >= item.availableStock}
                              className="p-1 hover:bg-[#FAF4E7] text-[#666] disabled:opacity-40"
                            >
                              <Plus className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        </td>
                        <td className="p-2 text-right font-bold font-mono text-[#202321]">
                          {formatCurrency(item.price * item.quantity)}
                        </td>
                        <td className="p-2 text-center">
                          <button
                            type="button"
                            onClick={() => removeItem(item.variantId)}
                            className="text-[#999] hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-3 bg-[#FAF8F5] border border-[#EAE4DC] rounded-xl text-center text-[#888] text-[11px]">
                No items added yet. Search above to add finished goods to this order.
              </div>
            )}
          </div>

          {/* Section 2: Delivery & Shipping Address */}
          <div className="space-y-2 pt-2 border-t border-[#EAE4DC]/80">
            <label className="font-semibold text-[#202321] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#B38B45]" />
              <span>2. Delivery Address</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] text-[#666] block mb-0.5">Recipient Full Name *</label>
                <input
                  type="text"
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="e.g. Priya Sundaram"
                  className="w-full px-2.5 py-1.5 bg-[#FAF8F5] border border-[#EAE4DC] rounded-lg text-[#202321] outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] text-[#666] block mb-0.5">Delivery Phone Number *</label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full px-2.5 py-1.5 bg-[#FAF8F5] border border-[#EAE4DC] rounded-lg text-[#202321] font-mono outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-[11px] text-[#666] block mb-0.5">Address Line 1 *</label>
                <input
                  type="text"
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="House/Flat No., Street, Building"
                  className="w-full px-2.5 py-1.5 bg-[#FAF8F5] border border-[#EAE4DC] rounded-lg text-[#202321] outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] text-[#666] block mb-0.5">City *</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#FAF8F5] border border-[#EAE4DC] rounded-lg text-[#202321] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-[#666] block mb-0.5">State *</label>
                  <input
                    type="text"
                    required
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-[#FAF8F5] border border-[#EAE4DC] rounded-lg text-[#202321] outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[#666] block mb-0.5">PIN Code *</label>
                  <input
                    type="text"
                    required
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="600001"
                    className="w-full px-2.5 py-1.5 bg-[#FAF8F5] border border-[#EAE4DC] rounded-lg text-[#202321] font-mono outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Pricing, Tender & Summary */}
          <div className="space-y-2 pt-2 border-t border-[#EAE4DC]/80">
            <label className="font-semibold text-[#202321] flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-[#B38B45]" />
              <span>3. Payment &amp; Total</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="text-[11px] text-[#666] block mb-0.5">Payment Method</label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value as any)}
                  className="w-full px-2.5 py-1.5 bg-[#FAF8F5] border border-[#EAE4DC] rounded-lg text-[#202321] outline-none cursor-pointer"
                >
                  <option value="COD">Cash on Delivery (COD)</option>
                  <option value="ONLINE">Online UPI / Payment Link</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] text-[#666] block mb-0.5">Discount (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(Number(e.target.value) || 0)}
                  className="w-full px-2.5 py-1.5 bg-[#FAF8F5] border border-[#EAE4DC] rounded-lg text-[#202321] font-mono outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] text-[#666] block mb-0.5">Shipping Fee (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={shippingAmount}
                  onChange={(e) => setShippingAmount(Number(e.target.value) || 0)}
                  className="w-full px-2.5 py-1.5 bg-[#FAF8F5] border border-[#EAE4DC] rounded-lg text-[#202321] font-mono outline-none"
                />
              </div>
            </div>

            {/* Total Calculation Card */}
            <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#EAE4DC] space-y-1">
              <div className="flex justify-between text-[#666]">
                <span>Items Subtotal:</span>
                <span className="font-mono">{formatCurrency(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount:</span>
                  <span className="font-mono">-{formatCurrency(discountAmount)}</span>
                </div>
              )}
              {shippingAmount > 0 && (
                <div className="flex justify-between text-[#666]">
                  <span>Shipping:</span>
                  <span className="font-mono">+{formatCurrency(shippingAmount)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-sm text-[#202321] pt-1 border-t border-[#EAE4DC]">
                <span>Total Amount Due:</span>
                <span className="font-mono text-base text-[#B38B45]">{formatCurrency(grandTotal)}</span>
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EAE4DC]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#EAE4DC] text-[#202321] hover:bg-[#FAF4E7] font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || lineItems.length === 0}
              className="px-5 py-2 bg-[#202321] hover:bg-[#333] text-white rounded-xl font-semibold shadow-xs transition-colors disabled:opacity-40"
            >
              {isSubmitting ? "Creating Order..." : `Confirm & Save Order (${formatCurrency(grandTotal)})`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

