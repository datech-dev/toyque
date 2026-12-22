"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Search, Package, Truck, CheckCircle2, Clock, AlertCircle, Loader2, ExternalLink, Copy } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";

export default function TrackOrderPage() {
  const searchParams = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(searchParams.get("order") || "");
  const [contact, setContact] = useState(searchParams.get("phone") || "");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchTracking = async (orderNum: string, contactVal: string) => {
    if (!orderNum || !contactVal) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/storefront/track?order=${encodeURIComponent(orderNum)}&contact=${encodeURIComponent(contactVal)}`
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Order not found. Please verify details.");
      }
      setResult(data);
    } catch (err: any) {
      setError(err?.message || "Order details could not be found.");
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initialOrder = searchParams.get("order");
    const initialPhone = searchParams.get("phone");
    if (!initialOrder || !initialPhone) return;

    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        fetchTracking(initialOrder, initialPhone);
      }
    });
    return () => {
      active = false;
    };
  }, [searchParams]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchTracking(orderNumber, contact);
  };

  return (
    <div className="bg-[#FDFBF7] min-h-screen py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-xl mx-auto mb-10">
          <span className="text-xs uppercase tracking-[0.3em] text-[#6B7280] font-medium font-sans block mb-1">
            Live Order Status
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-normal text-[#1F2421]">
            Track Your Order
          </h1>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-2 font-light">
            Monitor real-time packing, quality inspection, and courier dispatch milestones.
          </p>
        </div>

        {/* Tracking Form */}
        <div className="bg-white p-6 sm:p-8 rounded-xl border border-[#EAE4DC] shadow-sm mb-10">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-[#1F2421] font-medium mb-1">
                  Order Number
                </label>
                <input
                  type="text"
                  required
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  placeholder="e.g. TQ-ORD-00001"
                  className="w-full bg-[#FDFBF7] border border-[#EAE4DC] rounded p-2.5 text-xs text-[#1F2421] outline-none focus:border-[#D4AF37]"
                />
              </div>
              <div>
                <label className="block text-[#1F2421] font-medium mb-1">
                  10-Digit Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="e.g. 9840123456"
                  className="w-full bg-[#FDFBF7] border border-[#EAE4DC] rounded p-2.5 text-xs text-[#1F2421] outline-none focus:border-[#D4AF37]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-6 bg-[#1F2421] text-white text-xs font-semibold tracking-widest uppercase rounded hover:bg-[#1F2421]/90 transition-colors flex items-center justify-center gap-2"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  <span>Track Order</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Error Message */}
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-xs flex items-center gap-2 mb-8">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Tracking Details */}
        {result && (
          <div className="bg-white p-6 sm:p-8 rounded-xl border border-[#EAE4DC] shadow-sm space-y-6 animate-fade-in-scale">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#EAE4DC] gap-2">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-[#6B7280]">Order Reference</span>
                <h3 className="font-heading text-xl font-bold text-[#9A6B00]">{result.orderNumber}</h3>
              </div>
              <div className="sm:text-right text-xs">
                <span className="text-[#6B7280]">Current Status: </span>
                <span className="font-semibold text-emerald-700 uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200">
                  {result.status}
                </span>
              </div>
            </div>

            {/* Courier Dispatch & Live Tracking Card */}
            {result.courierName && (
              <div className="p-4 bg-[#FAF8F5] rounded-xl border border-[#EAE4DC] space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-[#460329]" />
                    <span className="text-xs font-bold text-[#1F2421]">
                      Carrier: {result.courierName}
                    </span>
                  </div>
                  {result.dispatchedAt && (
                    <span className="text-[11px] text-slate-500 font-mono">
                      Dispatched {new Date(result.dispatchedAt).toLocaleDateString("en-IN")}
                    </span>
                  )}
                </div>

                {result.trackingNumber && (
                  <div className="flex items-center justify-between pt-1 border-t border-[#EAE4DC] text-xs">
                    <span className="text-slate-500">AWB Tracking Number:</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#1F2421]">
                        {result.trackingNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(result.trackingNumber);
                          toast.success("AWB Number copied to clipboard!");
                        }}
                        className="p-1 text-slate-400 hover:text-slate-700"
                        title="Copy AWB Number"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {result.trackingUrl && (
                  <div className="pt-2 border-t border-[#EAE4DC] flex justify-end">
                    <a
                      href={result.trackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#460329] hover:underline"
                    >
                      <span>Track on {result.courierName} Portal</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </div>
            )}

            {/* Order & Shipment Milestone Stepper */}
            {(() => {
              const s = String(result.status || "").toUpperCase();
              const liveStatus = String(result.liveTracking?.currentStatus || "").toLowerCase();
              const isDelivered = s === "DELIVERED" || liveStatus.includes("delivered");
              const isOutForDelivery = !isDelivered && liveStatus.includes("out for delivery");
              const isDispatched =
                isDelivered ||
                isOutForDelivery ||
                s === "DISPATCHED" ||
                liveStatus.includes("in transit") ||
                liveStatus.includes("dispatched") ||
                Boolean(result.dispatchedAt);
              const isPacked = isDispatched || s === "PACKED";
              const isConfirmed = isPacked || s === "CONFIRMED" || s !== "CANCELLED";

              const steps = [
                { label: "Confirmed", done: isConfirmed },
                { label: "Packed", done: isPacked },
                { label: "In Transit", done: isDispatched },
                { label: "Out for Delivery", done: isOutForDelivery || isDelivered },
                { label: "Delivered", done: isDelivered },
              ];

              return (
                <div className="pt-2">
                  <div className="grid grid-cols-5 gap-2 text-center">
                    {steps.map((step, idx) => (
                      <div key={step.label} className="flex flex-col items-center gap-1.5">
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold border ${
                            step.done
                              ? "bg-[#1F2421] text-white border-[#1F2421]"
                              : "bg-[#FAF8F5] text-[#6B7280] border-[#EAE4DC]"
                          }`}
                        >
                          {step.done ? "✓" : idx + 1}
                        </div>
                        <span
                          className={`text-[10px] leading-tight font-medium ${
                            step.done ? "text-[#1F2421]" : "text-[#6B7280]"
                          }`}
                        >
                          {step.label}
                        </span>
                      </div>
                    ))}
                  </div>
                  {result.liveTracking?.statusLocation && (
                    <p className="text-[11px] text-[#6B7280] text-center mt-3">
                      Latest location:{" "}
                      <span className="font-semibold text-[#1F2421]">
                        {result.liveTracking.statusLocation}
                      </span>
                      {result.liveTracking.currentStatus && (
                        <> — {result.liveTracking.currentStatus}</>
                      )}
                    </p>
                  )}
                </div>
              );
            })()}

            {/* Expected Delivery */}
            {result.expectedDeliveryDate && (
              <div className="p-4 bg-[#F8F4EE] rounded-lg border border-[#EAE4DC] flex items-center gap-3 text-xs text-[#1F2421]">
                <Clock className="w-5 h-5 text-[#9A6B00] flex-shrink-0" />
                <div>
                  <span className="font-semibold">Estimated Delivery: </span>
                  <span>{new Date(result.expectedDeliveryDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</span>
                </div>
              </div>
            )}

            {/* Timeline */}
            <div>
              <h4 className="text-xs font-semibold text-[#1F2421] uppercase tracking-wider mb-4">
                Shipment &amp; Delivery Updates
              </h4>
              <div className="space-y-4">
                {result.timeline?.length > 0 ? (
                  result.timeline.map((step: any, idx: number) => (
                    <div key={idx} className="flex gap-3 text-xs">
                      <div className="flex flex-col items-center">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] ${idx === 0 ? "bg-[#1F2421] text-white" : "bg-[#F8F4EE] text-[#9A6B00] border border-[#EAE4DC]"}`}>
                          {idx === 0 ? "✓" : "•"}
                        </div>
                        {idx < result.timeline.length - 1 && <div className="w-px h-8 bg-[#EAE4DC] my-1" />}
                      </div>
                      <div className="flex-1 pb-2">
                        <span className="font-semibold text-[#1F2421]">{step.status}</span>
                        {step.notes && <p className="text-[#6B7280] mt-0.5">{step.notes}</p>}
                        {step.timestamp && (
                          <span className="text-[10px] text-[#6B7280]/80 block mt-1">
                            {new Date(step.timestamp).toLocaleString("en-IN")}
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[#6B7280]">Order confirmed and being prepared for dispatch.</p>
                )}
              </div>
            </div>

            {/* Ordered Items */}
            <div className="pt-4 border-t border-[#EAE4DC]">
              <h4 className="text-xs font-semibold text-[#1F2421] uppercase tracking-wider mb-2">
                Items in this Order
              </h4>
              <div className="divide-y divide-[#EAE4DC] text-xs">
                {result.items.map((i: any, idx: number) => (
                  <div key={idx} className="py-2 flex justify-between">
                    <span className="text-[#1F2421]">
                      {i.description || `${i.variant?.product?.name || "Item"} (${i.variant?.variantName || ""})`} (×{i.quantity})
                    </span>
                    {typeof i.price === "number" && (
                      <span className="font-medium text-[#9A6B00]">{formatCurrency(i.price)}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

