"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Barcode,
  Package,
  CheckCircle2,
  AlertCircle,
  Truck,
  RotateCcw,
  Check,
  Search,
  Volume2,
  VolumeX,
  FileText,
  Printer,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { packOrderItemAction, getOrderBillDataAction } from "@/actions/order.actions";
import { lookupBarcodeAction } from "@/actions/barcode.actions";
import { RuhaAuraBill, BillData } from "@/components/billing/ruha-aura-bill";

interface OrderItemData {
  id: string;
  variantId: string;
  variantSku: string;
  variantBarcode: string | null;
  variantName: string;
  productName: string;
  quantity: number;
  packedQuantity: number;
  isPacked: boolean;
}

interface PackOrderData {
  id: string;
  orderNumber: string;
  customerName: string;
  channel: string;
  status: string;
  items: OrderItemData[];
}

interface ScanToPackManagerProps {
  initialOrders: PackOrderData[];
}

export function ScanToPackManager({ initialOrders }: ScanToPackManagerProps) {
  const [orders, setOrders] = useState<PackOrderData[]>(initialOrders);
  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    initialOrders[0]?.id || ""
  );
  const [scannedCode, setScannedCode] = useState("");
  const [scanStatus, setScanStatus] = useState<"idle" | "match" | "mismatch" | "already_packed">("idle");
  const [lastMessage, setLastMessage] = useState<string>("");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [activeBill, setActiveBill] = useState<BillData | null>(null);
  const [isLoadingBill, setIsLoadingBill] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const currentOrder = orders.find((o) => o.id === selectedOrderId);

  const handleOpenBill = async () => {
    if (!currentOrder) return;
    setIsLoadingBill(true);
    try {
      const res = await getOrderBillDataAction(currentOrder.id);
      if (res.success && res.data) {
        setActiveBill(res.data as any);
        setBillModalOpen(true);
      } else {
        toast.error(res.error || "Failed to load order invoice.");
      }
    } catch {
      toast.error("Could not fetch order bill.");
    } finally {
      setIsLoadingBill(false);
    }
  };

  // Play simple synth beep via Web Audio API
  const playBeep = (isSuccess: boolean) => {
    if (!soundEnabled || typeof window === "undefined") return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (isSuccess) {
        osc.frequency.setValueAtTime(880, audioCtx.currentTime); // High pitch (A5)
        gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.12);
      } else {
        osc.frequency.setValueAtTime(220, audioCtx.currentTime); // Low buzz (A3)
        gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.25);
      }
    } catch {
      // AudioContext not supported
    }
  };

  useEffect(() => {
    // Keep focus in scan input for continuous barcode wedge reading
    inputRef.current?.focus();
  }, [selectedOrderId]);

  const handleScanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = scannedCode.trim();
    if (!code) return;

    if (!currentOrder) {
      toast.error("Please select an order first.");
      setScannedCode("");
      return;
    }

    // Find if this scanned code matches any item in the order
    const matchingItem = currentOrder.items.find(
      (item) =>
        item.variantBarcode === code ||
        item.variantSku === code ||
        item.variantBarcode === code.toUpperCase() ||
        item.variantSku === code.toUpperCase()
    );

    if (!matchingItem) {
      setScanStatus("mismatch");
      setLastMessage(`Scanned barcode "${code}" does not belong to any item in order ${currentOrder.orderNumber}`);
      playBeep(false);
      toast.error(`Mismatch: Item ${code} not in order`);
      setScannedCode("");
      return;
    }

    if (matchingItem.packedQuantity >= matchingItem.quantity) {
      setScanStatus("already_packed");
      setLastMessage(`Item "${matchingItem.productName}" is already fully packed (${matchingItem.packedQuantity}/${matchingItem.quantity})`);
      playBeep(false);
      toast.warning(`Already packed: ${matchingItem.variantSku}`);
      setScannedCode("");
      return;
    }

    // Call pack action
    try {
      const res = await packOrderItemAction(currentOrder.id, matchingItem.id, code);
      if (res.success) {
        setScanStatus("match");
        setLastMessage(`Verified & Packed: ${matchingItem.productName} (${matchingItem.variantSku})`);
        playBeep(true);
        toast.success(`Packed: ${matchingItem.variantSku}`);

        // Update local state
        setOrders((prev) =>
          prev.map((o) => {
            if (o.id !== currentOrder.id) return o;
            return {
              ...o,
              items: o.items.map((it) => {
                if (it.id !== matchingItem.id) return it;
                const newPacked = it.packedQuantity + 1;
                return {
                  ...it,
                  packedQuantity: newPacked,
                  isPacked: newPacked === it.quantity,
                };
              }),
            };
          })
        );
      } else {
        setScanStatus("mismatch");
        setLastMessage(res.error || "Packing failed");
        playBeep(false);
        toast.error(res.error || "Failed to pack item");
      }
    } catch (err: any) {
      setScanStatus("mismatch");
      setLastMessage(err?.message || "Server error");
      playBeep(false);
      toast.error("Packing error occurred");
    } finally {
      setScannedCode("");
      inputRef.current?.focus();
    }
  };

  const isAllPacked =
    currentOrder &&
    currentOrder.items.length > 0 &&
    currentOrder.items.every((it) => it.packedQuantity >= it.quantity);

  return (
    <div className="space-y-6">
      {/* Operational Mode Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card border border-border p-4 rounded-xl shadow-xs">
        <div className="flex items-center gap-2.5">
          <Package className="w-5 h-5 text-accent-gold-text" />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-heading font-bold text-sm text-foreground">
                Order Fulfillment &amp; Packing
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-300">
                Existing-Order Verification (No New Sale • No Duplicate Stock Exit)
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Scan Code 128 barcodes or SKUs to verify pick-and-pack accuracy against the existing order. Reuses that order&apos;s bill for viewing/printing.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {currentOrder && (
            <button
              type="button"
              onClick={handleOpenBill}
              disabled={isLoadingBill}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-semibold text-foreground bg-background hover:bg-muted transition-colors shadow-2xs disabled:opacity-50"
              title="View or print official bill for this existing order without modifying stock or billing"
            >
              <FileText className="w-3.5 h-3.5 text-accent-gold-text" />
              <span>{isLoadingBill ? "Loading Bill..." : "View / Print Order Bill"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs text-muted-foreground hover:text-foreground bg-background transition-colors"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-emerald-600" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>Sound {soundEnabled ? "On" : "Off"}</span>
          </button>
        </div>
      </div>

      {/* Top Controls Card */}
      <div className="bg-card rounded-xl border border-border p-5 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Order Selector */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <label className="text-xs font-semibold text-foreground whitespace-nowrap">
            Active Order:
          </label>
          <select
            value={selectedOrderId}
            onChange={(e) => {
              setSelectedOrderId(e.target.value);
              setScanStatus("idle");
              setLastMessage("");
            }}
            className="flex-1 md:w-64 px-3 py-2 bg-background border border-input rounded-lg text-xs font-medium text-foreground outline-none cursor-pointer"
          >
            {orders.length === 0 ? (
              <option value="">No pending orders to pack</option>
            ) : (
              orders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.orderNumber} — {o.customerName} ({o.channel})
                </option>
              ))
            )}
          </select>
        </div>

        {currentOrder && (
          <div className="text-xs text-muted-foreground">
            Packing items for <strong className="text-foreground">{currentOrder.customerName}</strong> • {currentOrder.items.length} SKUs
          </div>
        )}
      </div>

      {/* Main Barcode Scanner Wedge Area */}
      <div className="bg-card rounded-xl border border-border p-6 shadow-xs">
        <form onSubmit={handleScanSubmit} className="space-y-3">
          <label className="block text-xs font-semibold text-foreground uppercase tracking-wider">
            Barcode Scanner Input (Auto-Focus)
          </label>

          <div className="relative">
            <Barcode className="absolute left-4 top-1/2 -translate-y-1/2 w-6 h-6 text-muted-foreground" />
            <input
              ref={inputRef}
              type="text"
              value={scannedCode}
              onChange={(e) => setScannedCode(e.target.value)}
              placeholder="Scan barcode with scanner gun or type SKU and press Enter..."
              className="w-full pl-12 pr-4 py-3.5 text-sm sm:text-base font-mono bg-background border-2 border-border focus:border-primary rounded-xl outline-none transition-colors"
            />
          </div>
        </form>

        {/* Scan Feedback Banner */}
        {scanStatus !== "idle" && (
          <div
            className={`mt-4 p-4 rounded-xl border flex items-center gap-3 transition-all ${
              scanStatus === "match"
                ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                : scanStatus === "already_packed"
                ? "bg-amber-50 border-amber-300 text-amber-900"
                : "bg-rose-50 border-rose-300 text-rose-900"
            }`}
          >
            {scanStatus === "match" ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-600 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-6 h-6 flex-shrink-0" />
            )}
            <div className="text-xs sm:text-sm font-semibold">
              {lastMessage}
            </div>
          </div>
        )}
      </div>

      {/* Order Packing Verification Table */}
      {currentOrder && (
        <div className="bg-card rounded-xl border border-border overflow-hidden shadow-xs">
          <div className="p-4 bg-surface-subtle border-b border-border flex items-center justify-between">
            <div>
              <h3 className="font-heading font-semibold text-sm text-foreground">
                Order Items Verification ({currentOrder.items.length} SKUs)
              </h3>
              <p className="text-[11px] text-muted-foreground">
                Destination: {currentOrder.customerName}
              </p>
            </div>

            {isAllPacked && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold animate-fade-in-scale">
                <Check className="w-4 h-4 text-emerald-700" />
                <span>100% Verified & Packed</span>
              </div>
            )}
          </div>

          <div className="divide-y divide-border">
            {currentOrder.items.map((item) => {
              const packed = item.packedQuantity;
              const total = item.quantity;
              const complete = packed >= total;

              return (
                <div
                  key={item.id}
                  className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                    complete ? "bg-emerald-50/40" : "bg-card"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-xs sm:text-sm text-foreground">
                        {item.productName}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-secondary text-foreground border border-border font-medium">
                        {item.variantName}
                      </span>
                    </div>

                    <div className="text-xs font-mono text-muted-foreground flex items-center gap-3">
                      <span>SKU: {item.variantSku}</span>
                      {item.variantBarcode && <span>Barcode: {item.variantBarcode}</span>}
                    </div>
                  </div>

                  {/* Quantity Indicator */}
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-xs font-semibold text-foreground">
                        Packed: <strong className={complete ? "text-emerald-700 font-bold" : "text-amber-700"}>{packed}</strong> / {total}
                      </div>
                      <div className="w-28 bg-neutral-200 rounded-full h-1.5 mt-1 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${complete ? "bg-emerald-600" : "bg-amber-500"}`}
                          style={{ width: `${Math.min(100, (packed / total) * 100)}%` }}
                        />
                      </div>
                    </div>

                    <div className="w-8 flex items-center justify-center">
                      {complete ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <div className="w-5 h-5 rounded-full border-2 border-neutral-300 flex items-center justify-center text-[10px] text-muted-foreground font-bold">
                          {total - packed}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Existing Order Printable Bill Modal */}
      {billModalOpen && activeBill && (
        <div className="fixed inset-0 bg-black/60 z-50 overflow-y-auto flex items-center justify-center p-4 backdrop-blur-2xs animate-fade-in">
          <div className="bg-card border border-border w-full max-w-4xl rounded-2xl shadow-2xl p-6 overflow-hidden my-8 animate-slide-up-fade">
            <div className="flex items-center justify-between pb-4 border-b border-border mb-4">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-accent-gold-text" />
                <div>
                  <h3 className="font-heading font-bold text-base text-foreground">
                    Order Bill &amp; Tax Invoice #{activeBill.orderNumber}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Original order bill for customer {activeBill.customerName} • Ready for viewing or printing
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBillModalOpen(false)}
                className="px-3.5 py-1.5 bg-secondary text-foreground text-xs font-semibold rounded-lg hover:bg-muted border border-border"
              >
                Close
              </button>
            </div>

            <RuhaAuraBill
              bill={activeBill}
              onClose={() => setBillModalOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
