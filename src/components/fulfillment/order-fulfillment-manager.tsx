"use client";

import { useState } from "react";
import { Truck, ExternalLink, Printer, Edit3, Copy, FileText, Upload, AlertCircle, X, RefreshCw, Sparkles } from "lucide-react";
import {
  updateOrderTrackingAction,
  updateShippingLabelAction,
  createDelhiveryShipmentAction,
  generateDelhiveryLabelAction,
  refreshDelhiveryTrackingAction,
} from "@/actions/fulfillment.actions";
import { toast } from "sonner";
import Link from "next/link";

interface OrderFulfillmentManagerProps {
  orderId: string;
  orderNumber: string;
  courierName?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  shippingLabelUrl?: string | null;
  status: string;
  dispatchedAt?: string | null;
}

export function OrderFulfillmentManager({
  orderId,
  orderNumber,
  courierName: initialCourierName,
  trackingNumber: initialTrackingNumber,
  trackingUrl: initialTrackingUrl,
  shippingLabelUrl: initialShippingLabelUrl,
  status,
  dispatchedAt,
}: OrderFulfillmentManagerProps) {
  const [courierName, setCourierName] = useState(initialCourierName || "");
  const [trackingNumber, setTrackingNumber] = useState(initialTrackingNumber || "");
  const [trackingUrl, setTrackingUrl] = useState(initialTrackingUrl || "");
  const [shippingLabelUrl, setShippingLabelUrl] = useState(initialShippingLabelUrl || "");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLabelModalOpen, setIsLabelModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDelhiveryBusy, setIsDelhiveryBusy] = useState<string | null>(null);
  const [liveScans, setLiveScans] = useState<
    { status: string; location: string; timestamp: string; instructions: string }[]
  >([]);
  const [liveSummary, setLiveSummary] = useState<{
    currentStatus: string;
    location: string;
    edd: string | null;
  } | null>(null);

  const handleCreateDelhiveryShipment = async () => {
    setIsDelhiveryBusy("create");
    try {
      const res = await createDelhiveryShipmentAction(orderId);
      if (!res.success) {
        throw new Error(res.error || "Failed to create Delhivery shipment.");
      }
      setCourierName("Delhivery");
      if (res.waybill) setTrackingNumber(res.waybill);
      if (res.trackingUrl) setTrackingUrl(res.trackingUrl);
      if (res.shippingLabelUrl) setShippingLabelUrl(res.shippingLabelUrl);
      toast.success(
        res.alreadyExists
          ? `Already manifested on Delhivery (AWB: ${res.waybill})`
          : `Delhivery shipment created! AWB: ${res.waybill}`
      );
    } catch (err: any) {
      toast.error(err.message || "Failed to create Delhivery shipment.");
    } finally {
      setIsDelhiveryBusy(null);
    }
  };

  const handleGenerateDelhiveryLabel = async () => {
    setIsDelhiveryBusy("label");
    try {
      const res = await generateDelhiveryLabelAction(orderId);
      if (!res.success) {
        throw new Error(res.error || "Failed to generate Delhivery label.");
      }
      if (res.shippingLabelUrl) setShippingLabelUrl(res.shippingLabelUrl);
      toast.success("Delhivery 4×6 shipping label generated!");
    } catch (err: any) {
      toast.error(err.message || "Failed to generate Delhivery label.");
    } finally {
      setIsDelhiveryBusy(null);
    }
  };

  const handleRefreshDelhiveryTracking = async () => {
    setIsDelhiveryBusy("track");
    try {
      const res = await refreshDelhiveryTrackingAction(orderId);
      if (!res.success || !res.tracking) {
        throw new Error(res.error || "No live tracking updates from Delhivery yet.");
      }
      setLiveSummary({
        currentStatus: res.tracking.currentStatus,
        location: res.tracking.statusLocation,
        edd: res.tracking.expectedDeliveryDate,
      });
      setLiveScans(res.tracking.scans || []);
      toast.success(
        res.statusUpdated
          ? "Live tracking synced and order status updated!"
          : `Live status: ${res.tracking.currentStatus || "Updated"}`
      );
    } catch (err: any) {
      toast.error(err.message || "Failed to refresh live tracking.");
    } finally {
      setIsDelhiveryBusy(null);
    }
  };

  // Edit form states
  const [formCourier, setFormCourier] = useState(courierName);
  const [formTracking, setFormTracking] = useState(trackingNumber);
  const [formUrl, setFormUrl] = useState(trackingUrl);
  const [markDispatched, setMarkDispatched] = useState(false);

  const [formLabelUrl, setFormLabelUrl] = useState(shippingLabelUrl);

  const handleCopyAwb = () => {
    if (!trackingNumber) return;
    navigator.clipboard.writeText(trackingNumber);
    toast.success("AWB Number copied to clipboard!");
  };

  const handleSaveTracking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCourier.trim() || !formTracking.trim()) {
      toast.error("Courier name and AWB tracking number are required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await updateOrderTrackingAction({
        orderId,
        courierName: formCourier.trim(),
        trackingNumber: formTracking.trim(),
        trackingUrl: formUrl.trim() || undefined,
        markDispatched,
      });

      if (!res.success) {
        throw new Error(res.error || "Failed to update tracking.");
      }

      setCourierName(formCourier.trim());
      setTrackingNumber(formTracking.trim());
      setTrackingUrl((res.data as any)?.trackingUrl || formUrl.trim());
      setIsModalOpen(false);
      toast.success("Courier tracking details updated successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to save tracking info.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveLabelUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await updateShippingLabelAction(orderId, formLabelUrl.trim());
      if (!res.success) throw new Error(res.error);
      setShippingLabelUrl(formLabelUrl.trim());
      setIsLabelModalOpen(false);
      toast.success("Official courier shipping label saved!");
    } catch (err: any) {
      toast.error(err.message || "Failed to update shipping label.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Current Tracking Overview */}
      {courierName && trackingNumber ? (
        <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#EAE4DC] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold">
              Carrier Partner
            </span>
            <span className="font-bold text-[#1F2421] text-xs px-2 py-0.5 rounded bg-white border border-[#EAE4DC]">
              {courierName}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold">
              AWB Tracking No.
            </span>
            <div className="flex items-center gap-1.5">
              <span className="font-mono font-bold text-xs text-[#1F2421]">
                {trackingNumber}
              </span>
              <button
                type="button"
                onClick={handleCopyAwb}
                title="Copy AWB Number"
                className="p-1 rounded hover:bg-white text-slate-500 hover:text-slate-800 transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {trackingUrl && (
            <div className="pt-2 border-t border-[#EAE4DC] flex justify-end">
              <a
                href={trackingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-[#460329] hover:underline inline-flex items-center gap-1"
              >
                <span>Track on Carrier Website</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}
        </div>
      ) : (
        <div className="p-3.5 rounded-xl bg-amber-50/50 border border-amber-200/80 text-amber-900 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">No courier AWB assigned yet</p>
            <p className="text-[11px] text-amber-700 mt-0.5">
              Fulfillment details will update customer live tracking once saved.
            </p>
          </div>
        </div>
      )}

      {/* Action Buttons Toolbar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
        <button
          type="button"
          onClick={() => {
            setFormCourier(courierName);
            setFormTracking(trackingNumber);
            setFormUrl(trackingUrl);
            setIsModalOpen(true);
          }}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[#EAE4DC] bg-white text-slate-800 hover:bg-[#FAF8F5] transition-colors shadow-2xs"
        >
          <Edit3 className="w-3.5 h-3.5 text-[#460329]" />
          <span>{courierName ? "Edit Courier / AWB" : "Assign Courier & AWB"}</span>
        </button>

          <Link
          href={`/orders/${orderId}/label`}
          target="_blank"
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[#460329] bg-[#460329] text-white hover:bg-[#32021d] transition-colors shadow-2xs"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print Internal Label</span>
        </Link>
      </div>

      {/* Delhivery Automation Actions */}
      <div className="flex flex-wrap gap-2">
        {!trackingNumber ? (
          <button
            type="button"
            onClick={handleCreateDelhiveryShipment}
            disabled={isDelhiveryBusy !== null}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isDelhiveryBusy === "create" ? "animate-pulse" : ""}`} />
            <span>
              {isDelhiveryBusy === "create"
                ? "Creating Delhivery Order..."
                : "Create Delhivery Shipment"}
            </span>
          </button>
        ) : (
          courierName.toLowerCase().includes("delhivery") && (
            <>
              <button
                type="button"
                onClick={handleGenerateDelhiveryLabel}
                disabled={isDelhiveryBusy !== null}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-sky-300 bg-sky-50 text-sky-800 hover:bg-sky-100 disabled:opacity-50"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>
                  {isDelhiveryBusy === "label"
                    ? "Generating Label..."
                    : "Fetch Delhivery Label"}
                </span>
              </button>
              <button
                type="button"
                onClick={handleRefreshDelhiveryTracking}
                disabled={isDelhiveryBusy !== null}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#EAE4DC] bg-white text-slate-700 hover:bg-[#FAF8F5] disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isDelhiveryBusy === "track" ? "animate-spin" : ""}`} />
                <span>
                  {isDelhiveryBusy === "track"
                    ? "Refreshing..."
                    : "Refresh Live Tracking"}
                </span>
              </button>
            </>
          )
        )}
      </div>

      {/* Live Delhivery Scan History */}
      {liveSummary && (
        <div className="p-3 rounded-xl bg-sky-50/60 border border-sky-200 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-sky-900">
              Delhivery Live: {liveSummary.currentStatus || "In Transit"}
            </span>
            {liveSummary.edd && (
              <span className="text-[11px] text-sky-700">
                EDD: {new Date(liveSummary.edd).toLocaleDateString("en-IN")}
              </span>
            )}
          </div>
          {liveSummary.location && (
            <p className="text-[11px] text-sky-800">Location: {liveSummary.location}</p>
          )}
          {liveScans.length > 0 && (
            <div className="pt-2 border-t border-sky-200/70 space-y-1.5 max-h-48 overflow-y-auto">
              {liveScans.slice(0, 8).map((scan, idx) => (
                <div key={idx} className="flex justify-between gap-2 text-[11px]">
                  <div>
                    <span className="font-medium text-slate-900">{scan.status}</span>
                    {scan.location && <span className="text-slate-600"> • {scan.location}</span>}
                  </div>
                  {scan.timestamp && (
                    <span className="text-slate-500 shrink-0 font-mono text-[10px]">
                      {new Date(scan.timestamp).toLocaleString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Official Courier Label Section */}
      <div className="pt-2 border-t border-[#EAE4DC] flex items-center justify-between text-xs">
        <span className="text-[11px] text-slate-500 font-medium">Official Carrier Label:</span>
        {shippingLabelUrl ? (
          <div className="flex items-center gap-2">
            <a
              href={shippingLabelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>View Label PDF</span>
            </a>
            <button
              onClick={() => setIsLabelModalOpen(true)}
              className="text-[11px] text-slate-400 hover:text-slate-600 underline"
            >
              Replace
            </button>
          </div>
        ) : (
          <button
            onClick={() => setIsLabelModalOpen(true)}
            className="text-xs font-semibold text-[#460329] hover:underline flex items-center gap-1"
          >
            <Upload className="w-3 h-3" />
            <span>Attach Label URL</span>
          </button>
        )}
      </div>

      {/* Modal 1: Edit Courier & Tracking */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-stone-200 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-[#460329]" />
                <h3 className="font-heading font-semibold text-base text-stone-900">
                  Courier &amp; AWB Tracking
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-stone-400 hover:text-stone-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTracking} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-stone-700 font-semibold mb-1">
                  Courier / Logistics Partner *
                </label>
                <input
                  type="text"
                  required
                  value={formCourier}
                  onChange={(e) => setFormCourier(e.target.value)}
                  placeholder="e.g. Delhivery, Blue Dart, Shiprocket, DTDC"
                  className="w-full bg-[#FAF8F5] border border-stone-200 rounded-lg p-2.5 text-xs text-stone-900 outline-none focus:border-[#460329]"
                />
                <div className="flex gap-1.5 mt-1.5 flex-wrap">
                  {["Delhivery", "Blue Dart", "Shiprocket", "India Post", "DTDC"].map((partner) => (
                    <button
                      key={partner}
                      type="button"
                      onClick={() => setFormCourier(partner)}
                      className="text-[10px] px-2 py-0.5 rounded bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-200"
                    >
                      {partner}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1">
                  AWB / Consignment Tracking Number *
                </label>
                <input
                  type="text"
                  required
                  value={formTracking}
                  onChange={(e) => setFormTracking(e.target.value)}
                  placeholder="e.g. 1422198034521"
                  className="w-full bg-[#FAF8F5] border border-stone-200 rounded-lg p-2.5 text-xs font-mono text-stone-900 outline-none focus:border-[#460329]"
                />
              </div>

              <div>
                <label className="block text-stone-700 font-semibold mb-1">
                  Direct Tracking URL (Optional - Auto-generated for known couriers)
                </label>
                <input
                  type="url"
                  value={formUrl}
                  onChange={(e) => setFormUrl(e.target.value)}
                  placeholder="https://www.delhivery.com/track/package/..."
                  className="w-full bg-[#FAF8F5] border border-stone-200 rounded-lg p-2.5 text-xs text-stone-900 outline-none focus:border-[#460329]"
                />
              </div>

              {status !== "DISPATCHED" && status !== "DELIVERED" && (
                <div className="pt-2 flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="markDispatchedCheckbox"
                    checked={markDispatched}
                    onChange={(e) => setMarkDispatched(e.target.checked)}
                    className="w-4 h-4 rounded text-[#460329] focus:ring-[#460329]"
                  />
                  <label
                    htmlFor="markDispatchedCheckbox"
                    className="text-xs text-stone-700 select-none cursor-pointer font-medium"
                  >
                    Mark order as &quot;Dispatched&quot; now
                  </label>
                </div>
              )}

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#460329] hover:bg-[#32021d] rounded-lg disabled:opacity-50"
                >
                  {isSubmitting ? "Saving..." : "Save Tracking Info"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Attach Official Courier Label */}
      {isLabelModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-stone-200 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#460329]" />
                <h3 className="font-heading font-semibold text-base text-stone-900">
                  Official Courier Label PDF
                </h3>
              </div>
              <button
                onClick={() => setIsLabelModalOpen(false)}
                className="text-stone-400 hover:text-stone-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveLabelUrl} className="space-y-3.5 text-xs">
              <p className="text-stone-600">
                Attach the downloadable URL or Cloud Storage path of the official carrier shipping label (e.g. from Shiprocket, Delhivery, or Bluedart dashboard).
              </p>

              <div>
                <label className="block text-stone-700 font-semibold mb-1">
                  Label URL / Path
                </label>
                <input
                  type="url"
                  required
                  value={formLabelUrl}
                  onChange={(e) => setFormLabelUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full bg-[#FAF8F5] border border-stone-200 rounded-lg p-2.5 text-xs text-stone-900 outline-none focus:border-[#460329]"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsLabelModalOpen(false)}
                  className="px-3 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#460329] hover:bg-[#32021d] rounded-lg disabled:opacity-50"
                >
                  {isSubmitting ? "Saving..." : "Save Label"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

