import Link from "next/link";
import { getOrders } from "@/services/order.service";
import { OrderTable } from "@/components/orders/order-table";
import { MarketplaceSyncBar } from "@/components/orders/marketplace-sync-bar";
import { Plus, Package } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { OrderStatus, OrderChannel } from "@prisma/client";

export const dynamic = "force-dynamic";

interface OrdersPageProps {
  searchParams: Promise<{
    search?: string;
    status?: string;
    channel?: string;
    customerId?: string;
    page?: string;
    pageSize?: string;
  }>;
}

export default async function OrdersPage({ searchParams }: OrdersPageProps) {
  const params = await searchParams;

  const page = params.page ? parseInt(params.page, 10) : 1;
  const pageSize = params.pageSize ? parseInt(params.pageSize, 10) : 20;

  const data = await getOrders({
    search: params.search,
    status: params.status as OrderStatus | undefined,
    channel: params.channel as OrderChannel | undefined,
    customerId: params.customerId,
    page,
    pageSize,
  });

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground font-heading">
            Omnichannel Orders
          </h1>
          <p className="text-sm text-muted-foreground">
            Multi-channel orders across D2C Website, Amazon, Meesho, WhatsApp Concierge, and POS.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <MarketplaceSyncBar />
          <Link
            href="/packing"
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "h-9 text-xs gap-1.5",
            })}
          >
            <Package className="w-3.5 h-3.5" /> Scan-to-Pack
          </Link>
          <Link
            href="/orders/new"
            className={buttonVariants({
              variant: "default",
              size: "sm",
              className: "h-9 text-xs gap-1.5 bg-primary text-primary-foreground",
            })}
          >
            <Plus className="w-3.5 h-3.5" /> New Order
          </Link>
        </div>
      </div>

      {/* Main Table */}
      <OrderTable orders={data.orders as any} />

      {/* Pagination Controls */}
      {data.pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground pt-2">
          <span>
            Showing {(page - 1) * pageSize + 1} to{" "}
            {Math.min(page * pageSize, data.pagination.totalCount)} of{" "}
            {data.pagination.totalCount} orders
          </span>
          <div className="flex items-center gap-1">
            {page > 1 && (
              <Link
                href={`/orders?page=${page - 1}${params.search ? `&search=${params.search}` : ""}`}
                className={buttonVariants({ variant: "outline", size: "sm", className: "h-8 text-xs" })}
              >
                Previous
              </Link>
            )}
            {page < data.pagination.totalPages && (
              <Link
                href={`/orders?page=${page + 1}${params.search ? `&search=${params.search}` : ""}`}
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
