"use client";

import { useState } from "react";
import { TicketPercent, Copy, Check, Clock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/utils";

interface CustomerOffersSectionProps {
  offers: {
    available: Array<{
      id: string;
      name: string;
      code: string;
      description: string | null;
      discountType: string;
      discountValue: number;
      minOrderAmount: number;
      maxDiscountAmount: number | null;
      expiresAt: string | null;
      isPrivate: boolean;
      applicableNow: boolean;
    }>;
    used: Array<{
      id: string;
      code: string;
      name: string;
      discountAmount: number;
      orderNumber: string;
      redeemedAt: string;
    }>;
    expired: Array<{
      id: string;
      name: string;
      code: string;
      description: string | null;
      discountType: string;
      discountValue: number;
      expiresAt: string | null;
    }>;
  };
}

export function CustomerOffersSection({ offers }: CustomerOffersSectionProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopy = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    toast.success(`Copied code ${code}`);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E2E5F0] p-6 shadow-xs space-y-6">
      <div className="border-b border-[#E2E5F0] pb-4">
        <h2 className="text-lg font-extrabold text-[#1E2251] flex items-center gap-2">
          <TicketPercent className="w-5 h-5 text-[#F5B400]" />
          <span>My Offers &amp; Coupons</span>
        </h2>
        <p className="text-xs text-[#4A4F78] mt-0.5">
          Available offers for your account. Apply them during checkout for instant savings.
        </p>
      </div>

      {/* Available */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#1E2251]">
          Available Offers ({offers.available.length})
        </h3>
        {offers.available.length === 0 ? (
          <p className="text-xs text-[#4A4F78] bg-[#EDF3FF]/40 rounded-xl p-6 text-center border border-dashed border-[#E2E5F0]">
            No active offers available right now. Check back soon for festive &amp; birthday deals!
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {offers.available.map((o) => (
              <div
                key={o.id}
                className="p-4 rounded-xl border border-[#E2E5F0] bg-[#EDF3FF]/25 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg bg-[#FFC93C]/35 text-[#1E2251]">
                      {o.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(o.code)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1E2251] hover:underline cursor-pointer"
                    >
                      {copiedCode === o.code ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedCode === o.code ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                  <p className="text-sm font-bold text-[#1E2251]">{o.name}</p>
                  {o.description && <p className="text-xs text-[#4A4F78]">{o.description}</p>}
                  <div className="flex flex-wrap gap-2 text-[10px] font-semibold text-[#4A4F78] pt-1">
                    {o.minOrderAmount > 0 && (
                      <span>Min order: {formatCurrency(o.minOrderAmount)}</span>
                    )}
                    {o.maxDiscountAmount && (
                      <span>· Max off: {formatCurrency(o.maxDiscountAmount)}</span>
                    )}
                    {o.expiresAt && (
                      <span className="inline-flex items-center gap-1">
                        · <Clock className="w-3 h-3" /> Ends{" "}
                        {new Date(o.expiresAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </span>
                    )}
                  </div>
                </div>
                {o.isPrivate && (
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                    <ShieldCheck className="w-3.5 h-3.5" /> Exclusive for your account
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Used */}
      {offers.used.length > 0 && (
        <div className="space-y-2 pt-3 border-t border-[#E2E5F0]">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#1E2251]">
            Used Coupons ({offers.used.length})
          </h3>
          <div className="divide-y divide-[#E2E5F0] text-xs">
            {offers.used.map((u) => (
              <div key={u.id} className="py-2.5 flex items-center justify-between">
                <div>
                  <span className="font-mono font-bold text-[#1E2251]">{u.code}</span>
                  <span className="text-[#4A4F78] ml-2">on order {u.orderNumber}</span>
                </div>
                <span className="font-bold text-emerald-700">
                  Saved {formatCurrency(u.discountAmount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Expired */}
      {offers.expired.length > 0 && (
        <div className="space-y-2 pt-3 border-t border-[#E2E5F0]">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#4A4F78]">
            Expired ({offers.expired.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            {offers.expired.slice(0, 8).map((ex) => (
              <span
                key={ex.id}
                className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-500 font-mono text-[11px] line-through"
              >
                {ex.code}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
