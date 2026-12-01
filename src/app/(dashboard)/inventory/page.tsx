import Link from "next/link";
import { getInventoryOverview } from "@/services/inventory.service";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import {
  Boxes,
  AlertTriangle,
  CheckCircle2,
  Plus,
  Sliders,
  Barcode,
  Search,
} from "lucide-react";

export const dynamic = "force-dynamic";

interface InventoryPageProps {
  searchParams: Promise<{
    search?: string;
    stockStatus?: "all" | "in_stock" | "low_stock" | "out_of_stock";
    page?: string;
    pageSize?: string;
  }>;
}

export default async function InventoryPage({ searchParams }: InventoryPageProps) {
  const params = await searchParams;

  const page = params.page ? parseInt(params.page, 10) : 1;
  const pageSize = params.pageSize ? parseInt(params.pageSize, 10) : 25;

  const data = await getInventoryOverview({
    search: params.search,
    stockStatus: params.stockStatus || "all",
    page,
    pageSize,
  });

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground font-heading">
            Finished Goods Inventory Hub
          </h1>
          <p className="text-sm text-muted-foreground">
            Monitor real-time variant stock, 15-minute soft hold reservations, and COD allocations.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/inventory/new"
            className={buttonVariants({
              variant: "default",
              size: "sm",
              className: "h-9 text-xs gap-1.5 bg-primary text-primary-foreground",
            })}
          >
            <Plus className="w-3.5 h-3.5" /> Stock Intake (PO)
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <Card className="border border-border/60">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground uppercase">Available Units</p>
            <p className="text-xl font-bold font-mono text-emerald-600 mt-1">
              {data.stats.totalAvailableUnits}
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border/60">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground uppercase">Reserved (15m)</p>
            <p className="text-xl font-bold font-mono text-amber-600 mt-1">
              {data.stats.totalReservedUnits}
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border/60">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground uppercase">Allocated (COD)</p>
            <p className="text-xl font-bold font-mono text-blue-600 mt-1">
              {data.stats.totalAllocatedUnits}
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border/60">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground uppercase">Damaged Quarantine</p>
            <p className="text-xl font-bold font-mono text-red-600 mt-1">
              {data.stats.totalDamagedUnits}
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border/60">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground uppercase">Low / Out of Stock</p>
            <p className="text-xl font-bold font-mono text-foreground mt-1">
              {data.stats.lowStockCount + data.stats.outOfStockCount} SKUs
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <Link
          href="/inventory"
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            !params.stockStatus || params.stockStatus === "all"
              ? "bg-primary text-primary-foreground"
              : "bg-muted text-muted-foreground hover:bg-muted/80"
          }`}
        >
          All SKUs ({data.stats.totalVariants})
        </Link>
        <Link
          href="/inventory?stockStatus=in_stock"
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            params.stockStatus === "in_stock"
              ? "bg-primary text-primary-foreground"
              : "bg-muted text-muted-foreground hover:bg-muted/80"
          }`}
        >
          In Stock
        </Link>
        <Link
          href="/inventory?stockStatus=low_stock"
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            params.stockStatus === "low_stock"
              ? "bg-primary text-primary-foreground"
              : "bg-muted text-muted-foreground hover:bg-muted/80"
          }`}
        >
          Low Stock ({data.stats.lowStockCount})
        </Link>
        <Link
          href="/inventory?stockStatus=out_of_stock"
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            params.stockStatus === "out_of_stock"
              ? "bg-primary text-primary-foreground"
              : "bg-muted text-muted-foreground hover:bg-muted/80"
          }`}
        >
          Out of Stock ({data.stats.outOfStockCount})
        </Link>
      </div>

      {/* Inventory Table */}
      <Card className="border border-border/60">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40 text-muted-foreground uppercase font-medium border-b border-border/60">
                <tr>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Product &amp; Variant</th>
                  <th className="px-4 py-3 text-right">Available</th>
                  <th className="px-4 py-3 text-right">Reserved</th>
                  <th className="px-4 py-3 text-right">Allocated</th>
                  <th className="px-4 py-3 text-right">Quarantine</th>
                  <th className="px-4 py-3 text-right">Price</th>
                  <th className="px-4 py-3">Barcode</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {data.items.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">
                      No inventory records match the current filters.
                    </td>
                  </tr>
                ) : (
                  data.items.map((item) => (
                    <tr key={item.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 font-bold font-mono text-primary">
                        {item.sku}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-foreground">{item.product.name}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {item.variantName}
                          {item.color ? ` • ${item.color}` : ""}
                          {item.sizeOrStyle ? ` • ${item.sizeOrStyle}` : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold">
                        <span
                          className={`px-2 py-0.5 rounded ${
                            item.availableQuantity === 0
                              ? "bg-red-500/10 text-red-600 font-bold"
                              : item.availableQuantity <= 5
                              ? "bg-amber-500/10 text-amber-700 font-bold"
                              : "text-foreground"
                          }`}
                        >
                          {item.availableQuantity}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-muted-foreground">
                        {item.reservedQuantity}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-muted-foreground">
                        {item.allocatedQuantity}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-red-600">
                        {item.damagedQuarantineQuantity}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-foreground font-semibold">
                        {formatCurrency(Number(item.sellingPrice))}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-muted-foreground">
                        {item.barcode || "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Pagination Controls */}
      {data.pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground pt-2">
          <span>
            Showing {(page - 1) * pageSize + 1} to{" "}
            {Math.min(page * pageSize, data.pagination.totalCount)} of{" "}
            {data.pagination.totalCount} SKUs
          </span>
          <div className="flex items-center gap-1">
            {page > 1 && (
              <Link
                href={`/inventory?page=${page - 1}${params.stockStatus ? `&stockStatus=${params.stockStatus}` : ""}`}
                className={buttonVariants({ variant: "outline", size: "sm", className: "h-8 text-xs" })}
              >
                Previous
              </Link>
            )}
            {page < data.pagination.totalPages && (
              <Link
                href={`/inventory?page=${page + 1}${params.stockStatus ? `&stockStatus=${params.stockStatus}` : ""}`}
                className={buttonVariants({ variant: "outline", size: "sm", className: "h-8 text-xs" })}
              >
                Next
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
