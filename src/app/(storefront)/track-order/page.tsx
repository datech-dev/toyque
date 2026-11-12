"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Search, Package, Truck, CheckCircle2, Clock, AlertCircle, Loader2 } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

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
    if (initialOrder && initialPhone) {
      fetchTracking(initialOrder, initialPhone);
    }
  }, [searchParams]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchTracking(orderNumber, contact);
  };

  return (
    <div className="bg-[#F5F0E8] min-h-screen py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-xl mx-auto mb-10">
          <span className="text-xs uppercase tracking-[0.3em] text-[#806C59] font-medium font-sans block mb-1">
            Live Atelier Status
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-normal text-[#352A24]">
            Track Your Order
          </h1>
          <p className="text-xs sm:text-sm text-[#806C59] mt-2 font-light">
            Monitor real-time tailoring, quality inspection, and courier dispatch milestones.
          </p>
        </div>

        {/* Tracking Form */}
        <div className="bg-white p-6 sm:p-8 rounded-xl border border-[#927B6B]/20 shadow-sm mb-10">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-[#352A24] font-medium mb-1">
                  Order Number
                </label>
                <input
                  type="text"
                  required
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  placeholder="e.g. AZ-2026-0001"
                  className="w-full bg-[#F5F0E8] border border-[#927B6B]/30 rounded p-2.5 text-xs text-[#352A24] outline-none focus:border-[#713D45]"
                />
              </div>
              <div>
                <label className="block text-[#352A24] font-medium mb-1">
                  Phone Number or Email
                </label>
                <input
                  type="text"
                  required
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="e.g. 9840123456 or name@gmail.com"
                  className="w-full bg-[#F5F0E8] border border-[#927B6B]/30 rounded p-2.5 text-xs text-[#352A24] outline-none focus:border-[#713D45]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-6 bg-[#352A24] text-white text-xs font-semibold tracking-widest uppercase rounded hover:bg-[#713D45] transition-colors flex items-center justify-center gap-2"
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
          <div className="bg-white p-6 sm:p-8 rounded-xl border border-[#927B6B]/20 shadow-sm space-y-6 animate-fade-in-scale">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#927B6B]/15 gap-2">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-[#806C59]">Order Reference</span>
                <h3 className="font-heading text-xl font-bold text-[#713D45]">{result.orderNumber}</h3>
              </div>
              <div className="sm:text-right text-xs">
                <span className="text-[#806C59]">Current Status: </span>
                <span className="font-semibold text-emerald-700 uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200">
                  {result.status}
                </span>
              </div>
            </div>

            {/* Expected Delivery */}
            {result.expectedDeliveryDate && (
              <div className="p-4 bg-[#E9DFD1]/50 rounded-lg border border-[#927B6B]/20 flex items-center gap-3 text-xs text-[#352A24]">
                <Clock className="w-5 h-5 text-[#713D45] flex-shrink-0" />
                <div>
                  <span className="font-semibold">Estimated Completion / Delivery: </span>
                  <span>{new Date(result.expectedDeliveryDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</span>
                </div>
              </div>
            )}

            {/* Timeline */}
            <div>
              <h4 className="text-xs font-semibold text-[#352A24] uppercase tracking-wider mb-4">
                Production & Delivery Progression
              </h4>
              <div className="space-y-4">
                {result.timeline?.length > 0 ? (
                  result.timeline.map((step: any, idx: number) => (
                    <div key={idx} className="flex gap-3 text-xs">
                      <div className="flex flex-col items-center">
                        <div className="w-6 h-6 rounded-full bg-[#713D45] text-white flex items-center justify-center text-[10px]">
                          ✓
                        </div>
                        {idx < result.timeline.length - 1 && <div className="w-px h-8 bg-[#927B6B]/30 my-1" />}
                      </div>
                      <div className="flex-1 pb-2">
                        <span className="font-semibold text-[#352A24]">{step.status}</span>
                        {step.notes && <p className="text-[#806C59] mt-0.5">{step.notes}</p>}
                        <span className="text-[10px] text-[#806C59]/80 block mt-1">
                          {new Date(step.timestamp).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[#806C59]">Order confirmed and queued in production queue.</p>
                )}
              </div>
            </div>

            {/* Ordered Items */}
            <div className="pt-4 border-t border-[#927B6B]/15">
              <h4 className="text-xs font-semibold text-[#352A24] uppercase tracking-wider mb-2">
                Garments in this Order
              </h4>
              <div className="divide-y divide-[#927B6B]/10 text-xs">
                {result.items.map((i: any, idx: number) => (
                  <div key={idx} className="py-2 flex justify-between">
                    <span className="text-[#352A24]">{i.description} (x{i.quantity})</span>
                    <span className="font-medium text-[#713D45]">{formatCurrency(i.price)}</span>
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

