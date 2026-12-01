"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createOrderAction } from "@/actions/order.actions";
import { formatCurrency } from "@/lib/utils";
import { Plus, Trash2, Loader2, ShoppingBag } from "lucide-react";

interface CustomerOption {
  id: string;
  fullName: string;
  phone: string;
  addresses: {
    recipientName: string;
    phone: string;
    line1: string;
    line2?: string | null;
    city: string;
    state: string;
    pincode: string;
    isDefault: boolean;
  }[];
}

interface VariantOption {
  id: string;
  sku: string;
  name: string;
  price: number;
  stock: number;
}

interface ManualOrderFormProps {
  customers: CustomerOption[];
  variants: VariantOption[];
  preselectedCustomerId?: string;
}

export function ManualOrderForm({
  customers,
  variants,
  preselectedCustomerId,
}: ManualOrderFormProps) {
  const router = useRouter();
  const [selectedCustomerId, setSelectedCustomerId] = useState(preselectedCustomerId || "");
  const [channel, setChannel] = useState<
    "WHATSAPP_CONCIERGE" | "INSTAGRAM_MANUAL" | "WEBSITE_DIRECT"
  >("WHATSAPP_CONCIERGE");
  const [paymentMethod, setPaymentMethod] = useState<"ONLINE_GATEWAY" | "COD">("COD");

  const [items, setItems] = useState<{ variantId: string; quantity: number }[]>([
    { variantId: variants[0]?.id || "", quantity: 1 },
  ]);

  const [address, setAddress] = useState({
    recipientName: "",
    phone: "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    pincode: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleCustomerChange = (customerId: string) => {
    setSelectedCustomerId(customerId);
    const cust = customers.find((c) => c.id === customerId);
    if (cust) {
      const defaultAddr = cust.addresses.find((a) => a.isDefault) || cust.addresses[0];
      if (defaultAddr) {
        setAddress({
          recipientName: defaultAddr.recipientName,
          phone: defaultAddr.phone,
          line1: defaultAddr.line1,
          line2: defaultAddr.line2 || "",
          city: defaultAddr.city,
          state: defaultAddr.state,
          pincode: defaultAddr.pincode,
        });
      } else {
        setAddress((prev) => ({
          ...prev,
          recipientName: cust.fullName,
          phone: cust.phone,
        }));
      }
    }
  };

  const addItem = () => {
    setItems((prev) => [...prev, { variantId: variants[0]?.id || "", quantity: 1 }]);
  };

  const removeItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateItem = (idx: number, field: "variantId" | "quantity", val: string | number) => {
    setItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: val } : item))
    );
  };

  const subtotal = items.reduce((sum, item) => {
    const v = variants.find((variant) => variant.id === item.variantId);
    return sum + (v ? v.price * item.quantity : 0);
  }, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomerId) {
      setError("Please select a customer");
      return;
    }
    if (items.length === 0) {
      setError("Please add at least one line item");
      return;
    }
    if (!address.recipientName || !address.phone || !address.line1 || !address.city || !address.pincode) {
      setError("Please complete all required shipping address fields");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const res = await createOrderAction({
        channel,
        customerId: selectedCustomerId,
        items,
        shippingAddress: address,
        paymentMethod,
        transactionalConsent: true,
        marketingConsent: false,
      });

      if (!res.success || !res.data) {
        setError(res.error || "Failed to create order");
        return;
      }

      router.push(`/orders/${res.data.id}`);
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-600 font-medium">
          {error}
        </div>
      )}

      {/* Customer & Channel Selection */}
      <div className="bg-card rounded-xl border border-border/60 p-6 shadow-sm space-y-4">
        <h2 className="text-sm font-semibold text-foreground">Order Details</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Select Customer *
            </label>
            <select
              value={selectedCustomerId}
              onChange={(e) => handleCustomerChange(e.target.value)}
              className="w-full text-xs rounded-lg border border-border bg-background px-3 py-2"
              required
            >
              <option value="">-- Choose Customer --</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName} ({c.phone})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Sales Channel *
            </label>
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value as any)}
              className="w-full text-xs rounded-lg border border-border bg-background px-3 py-2"
            >
              <option value="WHATSAPP_CONCIERGE">WhatsApp Concierge</option>
              <option value="INSTAGRAM_MANUAL">Instagram Manual DM</option>
              <option value="WEBSITE_DIRECT">Website Direct (Staff Entry)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Payment Method
          </label>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="radio"
                name="paymentMethod"
                value="COD"
                checked={paymentMethod === "COD"}
                onChange={() => setPaymentMethod("COD")}
              />
              <span>Cash on Delivery (UNPAID_COD)</span>
            </label>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="radio"
                name="paymentMethod"
                value="ONLINE_GATEWAY"
                checked={paymentMethod === "ONLINE_GATEWAY"}
                onChange={() => setPaymentMethod("ONLINE_GATEWAY")}
              />
              <span>Online Payment Link / Advance</span>
            </label>
          </div>
        </div>
      </div>

      {/* Line Items */}
      <div className="bg-card rounded-xl border border-border/60 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">Line Items</h2>
          <button
            type="button"
            onClick={addItem}
            className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Product
          </button>
        </div>

        <div className="space-y-3">
          {items.map((item, idx) => {
            const v = variants.find((variant) => variant.id === item.variantId);
            return (
              <div
                key={idx}
                className="flex items-center gap-3 p-3 rounded-lg border border-border/60 bg-muted/20"
              >
                <div className="flex-1">
                  <select
                    value={item.variantId}
                    onChange={(e) => updateItem(idx, "variantId", e.target.value)}
                    className="w-full text-xs rounded border border-border bg-background px-2.5 py-1.5"
                  >
                    {variants.map((variant) => (
                      <option key={variant.id} value={variant.id}>
                        {variant.name} — {formatCurrency(variant.price)} (Stock: {variant.stock})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="w-20">
                  <input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(e) => updateItem(idx, "quantity", parseInt(e.target.value, 10) || 1)}
                    className="w-full text-xs rounded border border-border bg-background px-2 py-1.5 text-center font-mono"
                  />
                </div>
                <div className="w-24 text-right font-mono font-semibold text-xs">
                  {v ? formatCurrency(v.price * item.quantity) : "—"}
                </div>
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="pt-3 border-t border-border/60 flex justify-between items-center text-sm font-bold">
          <span>Subtotal</span>
          <span className="font-mono">{formatCurrency(subtotal)}</span>
        </div>
      </div>

      {/* Shipping Address */}
      <div className="bg-card rounded-xl border border-border/60 p-6 shadow-sm space-y-4">
        <h2 className="text-sm font-semibold text-foreground">Delivery Address</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-medium text-muted-foreground mb-1">
              Recipient Name *
            </label>
            <input
              type="text"
              value={address.recipientName}
              onChange={(e) => setAddress({ ...address, recipientName: e.target.value })}
              className="w-full text-xs rounded border border-border bg-background px-2.5 py-1.5"
              required
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-muted-foreground mb-1">
              Phone *
            </label>
            <input
              type="tel"
              value={address.phone}
              onChange={(e) => setAddress({ ...address, phone: e.target.value })}
              className="w-full text-xs rounded border border-border bg-background px-2.5 py-1.5"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-muted-foreground mb-1">
            Address Line 1 *
          </label>
          <input
            type="text"
            value={address.line1}
            onChange={(e) => setAddress({ ...address, line1: e.target.value })}
            className="w-full text-xs rounded border border-border bg-background px-2.5 py-1.5"
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-[11px] font-medium text-muted-foreground mb-1">
              City *
            </label>
            <input
              type="text"
              value={address.city}
              onChange={(e) => setAddress({ ...address, city: e.target.value })}
              className="w-full text-xs rounded border border-border bg-background px-2.5 py-1.5"
              required
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-muted-foreground mb-1">
              State *
            </label>
            <input
              type="text"
              value={address.state}
              onChange={(e) => setAddress({ ...address, state: e.target.value })}
              className="w-full text-xs rounded border border-border bg-background px-2.5 py-1.5"
              required
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-muted-foreground mb-1">
              Pincode *
            </label>
            <input
              type="text"
              maxLength={6}
              value={address.pincode}
              onChange={(e) => setAddress({ ...address, pincode: e.target.value })}
              className="w-full text-xs rounded border border-border bg-background px-2.5 py-1.5"
              required
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-4 py-2 text-xs font-semibold rounded-lg border border-border hover:bg-muted"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-1.5"
        >
          {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          Confirm &amp; Place Order
        </button>
      </div>
    </form>
  );
}

