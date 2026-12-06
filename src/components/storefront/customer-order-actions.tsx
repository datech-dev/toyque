"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ReturnReason } from "@prisma/client";
import { XCircle, RotateCcw, Loader2 } from "lucide-react";
import {
  cancelCustomerOrderAction,
  requestCustomerReturnAction,
} from "@/actions/customer-portal.actions";
import { toast } from "sonner";

interface CustomerOrderActionsProps {
  orderId: string;
  orderNumber: string;
  status: string;
}

export function CustomerOrderActions({
  orderId,
  orderNumber,
  status,
}: CustomerOrderActionsProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showReturnBox, setShowReturnBox] = useState(false);
  const [reason, setReason] = useState<ReturnReason>(ReturnReason.DEFECTIVE_PRODUCT);
  const [notes, setNotes] = useState("");

  const canCancel = status === "PENDING_PAYMENT" || status === "CONFIRMED";
  const canReturn = status === "DELIVERED";

  if (!canCancel && !canReturn) return null;

  const handleCancel = async () => {
    setLoading(true);
    try {
      const res = await cancelCustomerOrderAction(orderId, "Cancelled by customer");
      if (!res.success) {
        toast.error(res.error || "Could not cancel order.");
      } else {
        toast.success(res.message || `Order ${orderNumber} cancelled.`);
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await requestCustomerReturnAction({
        orderId,
        reason,
        notes,
      });
      if (!res.success) {
        toast.error(res.error || "Could not submit return request.");
      } else {
        toast.success(`Return request ${res.returnNumber} submitted.`);
        setShowReturnBox(false);
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pt-2 space-y-2">
      <div className="flex flex-wrap gap-2">
        {canCancel && (
          <button
            type="button"
            disabled={loading}
            onClick={handleCancel}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-lg border border-red-200 text-red-700 bg-red-50 hover:bg-red-100 transition-colors disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <XCircle className="w-3.5 h-3.5" />}
            <span>Cancel Order</span>
          </button>
        )}
        {canReturn && (
          <button
            type="button"
            disabled={loading}
            onClick={() => setShowReturnBox(!showReturnBox)}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-lg border border-amber-200 text-amber-800 bg-amber-50 hover:bg-amber-100 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{showReturnBox ? "Close Return Form" : "Request Return"}</span>
          </button>
        )}
      </div>

      {showReturnBox && (
        <form
          onSubmit={handleReturnSubmit}
          className="p-3 rounded-xl bg-[#FAF8F4] border border-[#EAE4DC] space-y-2.5 text-xs"
        >
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value as ReturnReason)}
            className="w-full bg-white border border-[#EAE4DC] rounded-lg px-2.5 py-1.5 text-xs"
          >
            <option value={ReturnReason.DEFECTIVE_PRODUCT}>Defective / Damaged Product</option>
            <option value={ReturnReason.WRONG_ITEM_SENT}>Wrong Item Received</option>
            <option value={ReturnReason.TRANSIT_DAMAGE}>Transit Damage</option>
            <option value={ReturnReason.CUSTOMER_DISLIKE}>Changed Mind / Not Needed</option>
          </select>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional details for our returns team..."
            className="w-full bg-white border border-[#EAE4DC] rounded-lg px-2.5 py-1.5 text-xs"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-3.5 py-1.5 rounded-lg bg-[#202321] text-white text-[11px] font-semibold uppercase tracking-wider disabled:opacity-50"
          >
            {loading ? "Submitting..." : "Submit Return Request"}
          </button>
        </form>
      )}
    </div>
  );
}
