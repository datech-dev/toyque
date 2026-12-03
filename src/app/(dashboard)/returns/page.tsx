import { getReturnsOverview } from "@/services/return.service";
import { ReturnsManager } from "@/components/returns/returns-manager";
import { RotateCcw } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Returns & Restock | Ruha Aura",
  description: "Inspect returned parcels, quarantine damaged units, and restock sellable items",
};

export default async function ReturnsPage() {
  const overview = await getReturnsOverview();

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground font-heading flex items-center gap-2">
          <RotateCcw className="w-6 h-6 text-primary" />
          Returns &amp; Restock Inspection
        </h1>
        <p className="text-sm text-muted-foreground">
          Log courier RTOs and customer returns, perform QC inspection, and safely restock sellable inventory.
        </p>
      </div>

      <ReturnsManager
        returns={overview.returns as any}
        returnableOrders={overview.returnableOrders as any}
        stats={overview.stats}
      />
    </div>
  );
}

