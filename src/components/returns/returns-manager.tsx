"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ReturnReason, ReturnStatus, ReturnInspectionStatus } from "@prisma/client";
import { createReturnAction, inspectReturnItemAction } from "@/actions/return.actions";
import { formatDate, formatCurrency } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  RotateCcw,
  Plus,
  PackageCheck,
  AlertTriangle,
  CheckCircle2,
  X,
  Loader2,
  Search,
} from "lucide-react";
import { toast } from "sonner";

interface ReturnItemRow {
  id: string;
  receivedQuantity: number;
  sellableQuantity: number;
  damagedQuantity: number;
  inspectionStatus: ReturnInspectionStatus;
  inspectedAt: Date | string | null;
  inspectedBy: { id: string; name: string } | null;
  variant: {
    id: string;
    sku: string;
    variantName: string;
    availableQuantity: number;
    returnPendingQuantity: number;
    damagedQuarantineQuantity: number;
    product: { id: string; name: string };
  };
}

interface ReturnRecordRow {
  id: string;
  returnNumber: string;
  reason: ReturnReason;
  status: ReturnStatus;
  notes: string | null;
  createdAt: Date | string;
  order: {
    id: string;
    orderNumber: string;
    status: string;
    totalAmount: number;
    customer: { id: string; fullName: string; phone: string } | null;
  };
  items: ReturnItemRow[];
}

interface ReturnableOrderRow {
  id: string;
  orderNumber: string;
  status: string;
  createdAt: Date | string;
  customer: { fullName: string; phone: string } | null;
  items: Array<{
    id: string;
    variantId: string;
    quantity: number;
    variant: {
      sku: string;
      variantName: string;
      product: { name: string };
    };
  }>;
}

interface ReturnsManagerProps {
  returns: ReturnRecordRow[];
  returnableOrders: ReturnableOrderRow[];
  stats: {
    totalReturns: number;
    pendingInspectionCount: number;
    restockedUnits: number;
    damagedUnits: number;
  };
}

const REASON_LABELS: Record<ReturnReason, string> = {
  DEFECTIVE_PRODUCT: "Defective Product",
  WRONG_ITEM_SENT: "Wrong Item Sent",
  TRANSIT_DAMAGE: "Transit Damage",
  CUSTOMER_DISLIKE: "Customer Dislike",
  RTO_UNDELIVERED: "RTO / Undelivered",
};

export function ReturnsManager({
  returns,
  returnableOrders,
  stats,
}: ReturnsManagerProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PENDING" | "CLOSED">("ALL");

  // Create Return Modal State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(returnableOrders[0]?.id || "");
  const [reason, setReason] = useState<ReturnReason>("RTO_UNDELIVERED");
  const [notes, setNotes] = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);

  // Inspect Modal State
  const [inspectTarget, setInspectTarget] = useState<{
    returnNumber: string;
    item: ReturnItemRow;
  } | null>(null);
  const [sellableQty, setSellableQty] = useState(0);
  const [damagedQty, setDamagedQty] = useState(0);
  const [inspecting, setInspecting] = useState(false);

  const selectedOrder = returnableOrders.find((o) => o.id === selectedOrderId);

  const filteredReturns = returns.filter((ret) => {
    if (
      statusFilter === "PENDING" &&
      ret.status !== ReturnStatus.REQUESTED &&
      ret.status !== ReturnStatus.RECEIVED &&
      ret.status !== ReturnStatus.INSPECTED
    ) {
      return false;
    }
    if (statusFilter === "CLOSED" && ret.status !== ReturnStatus.CLOSED && ret.status !== ReturnStatus.REJECTED) {
      return false;
    }
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      ret.returnNumber.toLowerCase().includes(q) ||
      ret.order.orderNumber.toLowerCase().includes(q) ||
      (ret.order.customer?.fullName || "").toLowerCase().includes(q) ||
      ret.items.some(
        (i) =>
          i.variant.sku.toLowerCase().includes(q) ||
          i.variant.product.name.toLowerCase().includes(q)
      )
    );
  });

  const handleOpenInspect = (returnNumber: string, item: ReturnItemRow) => {
    setInspectTarget({ returnNumber, item });
    setSellableQty(item.receivedQuantity);
    setDamagedQty(0);
  };

  const handleCreateReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) {
      toast.error("Please select a dispatched or delivered order.");
      return;
    }

    const itemsPayload = selectedOrder.items
      .map((oi) => ({
        orderItemId: oi.id,
        receivedQuantity: Number(quantities[oi.id] ?? 0),
      }))
      .filter((i) => i.receivedQuantity > 0);

    if (itemsPayload.length === 0) {
      toast.error("Enter at least 1 returned unit to log.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await createReturnAction({
        orderId: selectedOrder.id,
        reason,
        notes,
        items: itemsPayload,
      });
      if (res.success) {
        toast.success(`Return ${res.data?.returnNumber || ""} logged and queued for QC!`);
        setIsCreateOpen(false);
        setNotes("");
        setQuantities({});
        router.refresh();
      } else {
        toast.error(res.error || "Could not log return.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleInspectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectTarget) return;

    if (sellableQty + damagedQty !== inspectTarget.item.receivedQuantity) {
      toast.error(
        `Sellable + Damaged must equal ${inspectTarget.item.receivedQuantity} received units.`
      );
      return;
    }

    setInspecting(true);
    try {
      const res = await inspectReturnItemAction({
        returnItemId: inspectTarget.item.id,
        sellableQuantity: sellableQty,
        damagedQuantity: damagedQty,
      });
      if (res.success) {
        toast.success("QC complete: stock disposition updated.");
        setInspectTarget(null);
        router.refresh();
      } else {
        toast.error(res.error || "Inspection failed.");
      }
    } finally {
      setInspecting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border border-border/60">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground uppercase">Total Returns</p>
            <p className="text-2xl font-bold font-heading mt-1">{stats.totalReturns}</p>
          </CardContent>
        </Card>
        <Card className="border border-border/60">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground uppercase">Pending QC</p>
            <p className="text-2xl font-bold font-heading text-amber-600 mt-1">
              {stats.pendingInspectionCount}
            </p>
          </CardContent>
        </Card>
        <Card className="border border-border/60">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground uppercase">Restocked Sellable</p>
            <p className="text-2xl font-bold font-heading text-emerald-600 mt-1">
              {stats.restockedUnits}
            </p>
          </CardContent>
        </Card>
        <Card className="border border-border/60">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground uppercase">Damaged Quarantine</p>
            <p className="text-2xl font-bold font-heading text-rose-600 mt-1">
              {stats.damagedUnits}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-2 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search return #, order #, SKU, or customer..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-border bg-card focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex items-center gap-1.5">
            {(["ALL", "PENDING", "CLOSED"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  statusFilter === tab
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab === "ALL" ? "All" : tab === "PENDING" ? "Pending Inspection" : "Closed"}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (returnableOrders.length === 0) {
              toast.info("No dispatched or delivered orders are available for return yet.");
              return;
            }
            setIsCreateOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Log Return / RTO</span>
        </button>
      </div>

      {/* Returns List */}
      {filteredReturns.length === 0 ? (
        <Card className="border border-border/60">
          <CardContent className="p-10 text-center space-y-2">
            <RotateCcw className="w-8 h-8 text-muted-foreground/50 mx-auto" />
            <h3 className="text-sm font-semibold text-foreground">No returns recorded</h3>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              When dispatched or delivered orders come back as customer returns or courier RTOs, log them here to inspect items and restock sellable inventory.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredReturns.map((ret) => (
            <Card key={ret.id} className="border border-border/60 overflow-hidden">
              <div className="px-4 py-3 bg-muted/30 border-b border-border/60 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="font-mono font-bold text-foreground">{ret.returnNumber}</span>
                  <Link
                    href={`/orders/${ret.order.id}`}
                    className="font-mono text-primary hover:underline font-semibold"
                  >
                    {ret.order.orderNumber}
                  </Link>
                  <span className="text-muted-foreground">
                    {ret.order.customer?.fullName || "Guest"} • {formatCurrency(ret.order.totalAmount)}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-muted text-foreground/80 text-[11px]">
                    {REASON_LABELS[ret.reason] || ret.reason}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={ret.status} />
                  <span className="text-[11px] text-muted-foreground">{formatDate(ret.createdAt)}</span>
                </div>
              </div>

              <CardContent className="p-0">
                <div className="divide-y divide-border/50">
                  {ret.items.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-0.5">
                        <p className="font-semibold text-foreground">
                          {item.variant.product.name} — {item.variant.variantName}
                        </p>
                        <p className="text-[11px] text-muted-foreground font-mono">
                          SKU: {item.variant.sku} • Received: {item.receivedQuantity}
                          {item.inspectionStatus !== ReturnInspectionStatus.PENDING &&
                            ` • Sellable: ${item.sellableQuantity} • Damaged: ${item.damagedQuantity}`}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {item.inspectionStatus === ReturnInspectionStatus.PENDING ? (
                          <button
                            type="button"
                            onClick={() => handleOpenInspect(ret.returnNumber, item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 transition-colors cursor-pointer"
                          >
                            <PackageCheck className="w-3.5 h-3.5" />
                            <span>Inspect &amp; Restock</span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Inspected {item.inspectedBy ? `by ${item.inspectedBy.name}` : ""}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                {ret.notes && (
                  <div className="px-4 py-2 bg-muted/20 border-t border-border/40 text-[11px] text-muted-foreground">
                    Note: {ret.notes}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Return Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-xl max-w-lg w-full shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <h3 className="text-sm font-bold font-heading">Log Customer Return / RTO</h3>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="p-1 rounded hover:bg-muted text-muted-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateReturn} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-semibold mb-1">Dispatched / Delivered Order</label>
                <select
                  value={selectedOrderId}
                  onChange={(e) => {
                    setSelectedOrderId(e.target.value);
                    setQuantities({});
                  }}
                  className="w-full p-2 rounded-lg border border-border bg-background"
                >
                  {returnableOrders.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.orderNumber} — {o.customer?.fullName || "Guest"} ({o.status})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1">Return Reason</label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value as ReturnReason)}
                  className="w-full p-2 rounded-lg border border-border bg-background"
                >
                  {(Object.keys(REASON_LABELS) as ReturnReason[]).map((r) => (
                    <option key={r} value={r}>
                      {REASON_LABELS[r]}
                    </option>
                  ))}
                </select>
              </div>

              {selectedOrder && (
                <div className="space-y-2 border border-border rounded-lg p-3 bg-muted/20">
                  <p className="font-semibold">Received Quantities</p>
                  {selectedOrder.items.map((oi) => (
                    <div key={oi.id} className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-medium truncate">
                          {oi.variant.product.name} ({oi.variant.sku})
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          Ordered qty: {oi.quantity}
                        </p>
                      </div>
                      <input
                        type="number"
                        min={0}
                        max={oi.quantity}
                        value={quantities[oi.id] ?? 0}
                        onChange={(e) =>
                          setQuantities((prev) => ({
                            ...prev,
                            [oi.id]: Math.max(0, Math.min(oi.quantity, Number(e.target.value) || 0)),
                          }))
                        }
                        className="w-20 p-1.5 rounded border border-border bg-background text-right font-mono"
                      />
                    </div>
                  ))}
                </div>
              )}

              <div>
                <label className="block font-semibold mb-1">Notes (Optional)</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Courier AWB, packaging condition..."
                  className="w-full p-2 rounded-lg border border-border bg-background"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-lg border border-border text-xs font-semibold hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 disabled:opacity-50 inline-flex items-center gap-1.5"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Log Return</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Inspect & Restock Modal */}
      {inspectTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold font-heading">Inspect &amp; Restock</h3>
                <p className="text-[11px] text-muted-foreground">
                  {inspectTarget.returnNumber} • {inspectTarget.item.variant.sku}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectTarget(null)}
                className="p-1 rounded hover:bg-muted text-muted-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleInspectSubmit} className="p-5 space-y-4 text-xs">
              <div className="p-3 rounded-lg bg-muted/40 border border-border">
                <p className="font-semibold text-foreground">
                  {inspectTarget.item.variant.product.name} — {inspectTarget.item.variant.variantName}
                </p>
                <p className="text-muted-foreground mt-0.5">
                  Received units awaiting disposition: <strong>{inspectTarget.item.receivedQuantity}</strong>
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-emerald-700 dark:text-emerald-300">
                    Sellable (Restock)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={inspectTarget.item.receivedQuantity}
                    value={sellableQty}
                    onChange={(e) => {
                      const val = Math.max(
                        0,
                        Math.min(inspectTarget.item.receivedQuantity, Number(e.target.value) || 0)
                      );
                      setSellableQty(val);
                      setDamagedQty(inspectTarget.item.receivedQuantity - val);
                    }}
                    className="w-full p-2 rounded-lg border border-border bg-background font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-rose-700 dark:text-rose-300">
                    Damaged (Quarantine)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={inspectTarget.item.receivedQuantity}
                    value={damagedQty}
                    onChange={(e) => {
                      const val = Math.max(
                        0,
                        Math.min(inspectTarget.item.receivedQuantity, Number(e.target.value) || 0)
                      );
                      setDamagedQty(val);
                      setSellableQty(inspectTarget.item.receivedQuantity - val);
                    }}
                    className="w-full p-2 rounded-lg border border-border bg-background font-mono font-bold"
                  />
                </div>
              </div>

              <div className="flex items-start gap-2 p-2.5 rounded bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-800 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Sellable units immediately increment available stock and sync to connected marketplaces; damaged units move to quarantine.
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setInspectTarget(null)}
                  className="px-4 py-2 rounded-lg border border-border text-xs font-semibold hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={inspecting}
                  className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 disabled:opacity-50 inline-flex items-center gap-1.5"
                >
                  {inspecting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Confirm Disposition</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

