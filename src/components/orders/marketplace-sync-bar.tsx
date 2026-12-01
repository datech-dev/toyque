"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { syncMarketplaceOrdersAction } from "@/actions/integrations.actions";
import { toast } from "sonner";
import { RefreshCw } from "lucide-react";

export function MarketplaceSyncBar() {
  const router = useRouter();
  const [syncing, setSyncing] = useState<"amazon" | "meesho" | null>(null);

  const handleSync = async (channel: "amazon" | "meesho") => {
    setSyncing(channel);
    try {
      const res = await syncMarketplaceOrdersAction(channel);
      if (res.success) {
        const s = res.summary;
        toast.success(
          `${channel === "amazon" ? "Amazon India" : "Meesho"} sync: ${
            s.createdCount
          } imported, ${s.skippedDuplicateCount} duplicates skipped.`
        );
        router.refresh();
      } else {
        toast.error(res.error);
      }
    } catch {
      toast.error("Marketplace sync failed.");
    } finally {
      setSyncing(null);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => handleSync("amazon")}
        disabled={syncing !== null}
        className="h-9 px-3 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
      >
        <RefreshCw
          className={`w-3.5 h-3.5 ${syncing === "amazon" ? "animate-spin" : ""}`}
        />
        <span>{syncing === "amazon" ? "Syncing Amazon..." : "Sync Amazon"}</span>
      </button>

      <button
        type="button"
        onClick={() => handleSync("meesho")}
        disabled={syncing !== null}
        className="h-9 px-3 rounded-lg border border-pink-300 bg-pink-50 hover:bg-pink-100 text-pink-900 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
      >
        <RefreshCw
          className={`w-3.5 h-3.5 ${syncing === "meesho" ? "animate-spin" : ""}`}
        />
        <span>{syncing === "meesho" ? "Syncing Meesho..." : "Sync Meesho"}</span>
      </button>
    </div>
  );
}

