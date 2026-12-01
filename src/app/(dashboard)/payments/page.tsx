import Link from "next/link";
import { getPaymentsList } from "@/services/payment.service";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/status-badge";
import { CreditCard, IndianRupee, ArrowRight, ShieldCheck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Payments & Invoices | Ruha Aura",
};

interface PaymentsPageProps {
  searchParams: Promise<{
    search?: string;
    page?: string;
    pageSize?: string;
  }>;
}

export default async function PaymentsPage({ searchParams }: PaymentsPageProps) {
  const params = await searchParams;
  const page = params.page ? parseInt(params.page, 10) : 1;
  const pageSize = params.pageSize ? parseInt(params.pageSize, 10) : 20;

  const data = await getPaymentsList({
    search: params.search,
    page,
    pageSize,
  });

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground font-heading">
            Payment &amp; Settlement Ledger
          </h1>
          <p className="text-sm text-muted-foreground">
            Monitor captured online gateway payments, COD settlements, and two-step refunds.
          </p>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border border-border/60">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground uppercase">Total Paid / Captured</p>
            <p className="text-2xl font-bold font-mono text-emerald-600 mt-1">
              {formatCurrency(data.totalPaidAmount)}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Across {data.totalPaidCount} transactions
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border/60">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground uppercase">Payment Gateway Provider</p>
            <p className="text-xl font-bold font-heading text-foreground mt-1">
              Razorpay / Cashfree &amp; COD
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              HMAC-SHA256 Cryptographic Verification
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border/60">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground uppercase">Refund Integrity</p>
            <p className="text-xl font-bold font-heading text-foreground mt-1 flex items-center gap-1.5 text-emerald-600">
              <ShieldCheck className="w-5 h-5" /> Two-Step Capacity Locked
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Trigger B refund checks active
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Payments Table */}
      <Card className="border border-border/60">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40 text-muted-foreground uppercase font-medium border-b border-border/60">
                <tr>
                  <th className="px-4 py-3">Receipt / Payment #</th>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Provider</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {data.items.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                      No payment records found.
                    </td>
                  </tr>
                ) : (
                  data.items.map((p) => (
                    <tr key={p.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-foreground">
                        {p.paymentNumber}
                        {p.providerTransactionId && (
                          <p className="text-[10px] text-muted-foreground font-mono truncate max-w-[150px]">
                            {p.providerTransactionId}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-primary">
                        <Link href={`/orders/${p.order.id}`} className="hover:underline">
                          {p.order.orderNumber}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-foreground">{p.order.customer.fullName}</p>
                        <p className="text-[11px] text-muted-foreground">{p.order.customer.phone}</p>
                      </td>
                      <td className="px-4 py-3 font-semibold text-foreground">
                        {p.provider}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-foreground">
                        {formatCurrency(Number(p.amount))}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <StatusBadge status={p.status} type="payment" />
                      </td>
                      <td className="px-4 py-3 text-right text-muted-foreground whitespace-nowrap">
                        {new Date(p.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Pagination */}
      {data.pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground pt-2">
          <span>
            Showing {(page - 1) * pageSize + 1} to{" "}
            {Math.min(page * pageSize, data.pagination.totalCount)} of{" "}
            {data.pagination.totalCount} payments
          </span>
          <div className="flex items-center gap-1">
            {page > 1 && (
              <Link
                href={`/payments?page=${page - 1}`}
                className={buttonVariants({ variant: "outline", size: "sm", className: "h-8 text-xs" })}
              >
                Previous
              </Link>
            )}
            {page < data.pagination.totalPages && (
              <Link
                href={`/payments?page=${page + 1}`}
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
