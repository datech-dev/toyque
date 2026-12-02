"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { intakeStockAction, adjustStockAction } from "@/actions/inventory.actions";
import { Loader2, Plus, Sliders } from "lucide-react";

interface VariantOption {
  id: string;
  sku: string;
  name: string;
  stock: number;
}

interface StockIntakeFormProps {
  variants: VariantOption[];
}

export function StockIntakeForm({ variants }: StockIntakeFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"INTAKE" | "ADJUSTMENT">("INTAKE");
  const [variantId, setVariantId] = useState(variants[0]?.id || "");
  const [quantity, setQuantity] = useState(10);
  const [unitCostPrice, setUnitCostPrice] = useState<number | undefined>(undefined);
  const [referenceNumber, setReferenceNumber] = useState("");
  const [isDamagedWriteOff, setIsDamagedWriteOff] = useState(false);

  useEffect(() => {
    Promise.resolve().then(() => {
      setReferenceNumber((prev) => prev || `PO-${Date.now().toString().slice(-6)}`);
    });
  }, []);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!variantId) {
      setError("Please select a variant");
      return;
    }

    try {
      setLoading(true);
      setError("");

      if (mode === "INTAKE") {
        const res = await intakeStockAction({
          variantId,
          quantity: Number(quantity),
          unitCostPrice: unitCostPrice ? Number(unitCostPrice) : undefined,
          referenceNumber,
        });

        if (!res.success) {
          setError(res.error || "Failed to intake stock");
          return;
        }
      } else {
        const res = await adjustStockAction({
          variantId,
          deltaQuantity: Number(quantity),
          isDamagedWriteOff,
          reason: reason || "Manual stock correction",
        });

        if (!res.success) {
          setError(res.error || "Failed to adjust stock");
          return;
        }
      }

      router.push("/inventory");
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

      {/* Mode Toggle */}
      <div className="flex gap-2 p-1 bg-muted rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setMode("INTAKE")}
          className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
            mode === "INTAKE"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Purchase Receiving (Intake)
        </button>
        <button
          type="button"
          onClick={() => setMode("ADJUSTMENT")}
          className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
            mode === "ADJUSTMENT"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Stock Correction / Write-off
        </button>
      </div>

      <div className="bg-card rounded-xl border border-border/60 p-6 shadow-sm space-y-4">
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Product Variant *
          </label>
          <select
            value={variantId}
            onChange={(e) => setVariantId(e.target.value)}
            className="w-full text-xs rounded-lg border border-border bg-background px-3 py-2 font-mono"
            required
          >
            {variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.sku} — {v.name} (Current: {v.stock} in stock)
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              {mode === "INTAKE" ? "Quantity to Receive *" : "Quantity (Positive or Negative) *"}
            </label>
            <input
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(parseInt(e.target.value, 10) || 0)}
              className="w-full text-xs rounded-lg border border-border bg-background px-3 py-2 font-mono"
              required
            />
          </div>

          {mode === "INTAKE" ? (
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                PO / Delivery Reference *
              </label>
              <input
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                className="w-full text-xs rounded-lg border border-border bg-background px-3 py-2 font-mono"
                required
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                Adjustment Reason *
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Audit discrepancy, Water damaged"
                className="w-full text-xs rounded-lg border border-border bg-background px-3 py-2"
                required
              />
            </div>
          )}
        </div>

        {mode === "INTAKE" && (
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Unit Cost Price (Optional, updates variant cost)
            </label>
            <input
              type="number"
              step="0.01"
              value={unitCostPrice || ""}
              onChange={(e) => setUnitCostPrice(parseFloat(e.target.value) || undefined)}
              placeholder="e.g. 150.00"
              className="w-full text-xs rounded-lg border border-border bg-background px-3 py-2 font-mono"
            />
          </div>
        )}

        {mode === "ADJUSTMENT" && (
          <label className="flex items-center gap-2 cursor-pointer pt-2">
            <input
              type="checkbox"
              checked={isDamagedWriteOff}
              onChange={(e) => setIsDamagedWriteOff(e.target.checked)}
              className="rounded border-border text-primary"
            />
            <span className="text-xs text-foreground font-medium">
              Write off directly to Damaged Quarantine (Non-Dispatched Loss)
            </span>
          </label>
        )}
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
          {mode === "INTAKE" ? "Record Stock Intake" : "Apply Adjustment"}
        </button>
      </div>
    </form>
  );
}

