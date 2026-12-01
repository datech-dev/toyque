import Link from "next/link";
import { getCustomers, getCustomerStats } from "@/services/customer.service";
import { CustomerStatsCards } from "@/components/customers/customer-stats-cards";
import { CustomerListTable } from "@/components/customers/customer-list-table";
import { Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export const dynamic = "force-dynamic";

interface CustomersPageProps {
  searchParams: Promise<{
    search?: string;
    page?: string;
    pageSize?: string;
    sortBy?: "fullName" | "createdAt" | "totalOrders" | "lifetimeValue";
    sortOrder?: "asc" | "desc";
  }>;
}

export default async function CustomersPage({ searchParams }: CustomersPageProps) {
  const params = await searchParams;

  const page = params.page ? parseInt(params.page, 10) : 1;
  const pageSize = params.pageSize ? parseInt(params.pageSize, 10) : 20;

  const [data, stats] = await Promise.all([
    getCustomers({
      search: params.search,
      page,
      pageSize,
      sortBy: params.sortBy || "createdAt",
      sortOrder: params.sortOrder || "desc",
    }),
    getCustomerStats(),
  ]);

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground font-heading">
            Customer CRM &amp; Consent Hub
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage customer records, lifetime value, and WhatsApp transactional &amp; marketing consent.
          </p>
        </div>
        <Link
          href="/customers/new"
          className={buttonVariants({
            variant: "default",
            className: "bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm gap-1.5 text-xs font-semibold",
          })}
        >
          <Plus className="w-4 h-4" /> Add Customer
        </Link>
      </div>

      {/* KPI Stats */}
      <CustomerStatsCards stats={stats} />

      {/* Main Table */}
      <CustomerListTable customers={data.customers as any} />

      {/* Pagination Controls */}
      {data.pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground pt-2">
          <span>
            Showing {(page - 1) * pageSize + 1} to{" "}
            {Math.min(page * pageSize, data.pagination.totalCount)} of{" "}
            {data.pagination.totalCount} customers
          </span>
          <div className="flex items-center gap-1">
            {page > 1 && (
              <Link
                href={`/customers?page=${page - 1}${params.search ? `&search=${params.search}` : ""}`}
                className={buttonVariants({ variant: "outline", size: "sm", className: "h-8 text-xs" })}
              >
                Previous
              </Link>
            )}
            {page < data.pagination.totalPages && (
              <Link
                href={`/customers?page=${page + 1}${params.search ? `&search=${params.search}` : ""}`}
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
