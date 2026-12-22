import { notFound } from "next/navigation";
import { getCustomerById } from "@/services/customer.service";
import Link from "next/link";
import { formatCurrency } from "@/lib/utils";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import {
  Phone,
  MessageSquare,
  MapPin,
  Calendar,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  ArrowLeft,
  Edit,
} from "lucide-react";

export const dynamic = "force-dynamic";

interface CustomerDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function CustomerDetailPage({ params }: CustomerDetailPageProps) {
  const { id } = await params;
  const customer = await getCustomerById(id);

  if (!customer) {
    notFound();
  }

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      {/* Back button & Action */}
      <div className="flex items-center justify-between">
        <Link
          href="/customers"
          className="text-xs font-medium text-muted-foreground hover:text-foreground flex items-center gap-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Customers
        </Link>
        <Link
          href={`/customers/${customer.id}/edit`}
          className={buttonVariants({ variant: "outline", size: "sm", className: "h-8 text-xs gap-1.5" })}
        >
          <Edit className="w-3.5 h-3.5" /> Edit Profile
        </Link>
      </div>

      {/* Customer Header Card */}
      <Card className="border border-border/60">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-primary/10 text-primary font-bold text-xl font-heading flex items-center justify-center border border-primary/20">
                {customer.fullName.charAt(0).toUpperCase()}
              </div>
              <div>
                <h1 className="text-xl font-bold font-heading text-foreground flex items-center gap-2">
                  {customer.fullName}
                  {customer.vipCommunityJoined && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> VIP Community
                    </span>
                  )}
                  {customer.isBulkBuyer && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20">
                      Bulk Buyer
                    </span>
                  )}
                </h1>
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground mt-1">
                  <span className="flex items-center gap-1">
                    <Phone className="w-3 h-3" /> {customer.phone}
                  </span>
                  {customer.email && (
                    <span>• {customer.email}</span>
                  )}
                  <span>
                    • Customer since {new Date(customer.createdAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-6 border-t sm:border-t-0 sm:border-l border-border/60 pt-3 sm:pt-0 sm:pl-6 w-full sm:w-auto">
              <div>
                <p className="text-xs text-muted-foreground uppercase font-medium">Lifetime Spend</p>
                <p className="text-lg font-bold font-heading text-emerald-600 mt-0.5">
                  {formatCurrency(Number(customer.lifetimeValue))}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase font-medium">Orders</p>
                <p className="text-lg font-bold font-heading text-foreground mt-0.5">
                  {customer.totalOrders}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Consent Audit History & Addresses */}
        <div className="space-y-6">
          {/* WhatsApp & Marketing Consent Audit */}
          <Card className="border border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-primary" /> Consent Audit History
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between text-xs py-1 border-b border-border/40">
                <span className="text-muted-foreground">Transactional Updates</span>
                <span className={`font-semibold ${customer.transactionalOptIn ? "text-emerald-600" : "text-stone-500"}`}>
                  {customer.transactionalOptIn ? "Opted In" : "Not Opted In"}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs py-1 border-b border-border/40">
                <span className="text-muted-foreground">Marketing &amp; VIP Invite</span>
                <span className={`font-semibold ${customer.marketingOptIn ? "text-emerald-600" : "text-stone-500"}`}>
                  {customer.marketingOptIn ? "Opted In" : "Not Opted In"}
                </span>
              </div>

              <div className="mt-4">
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                  Audit Log Entries
                </p>
                {customer.consentHistory.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic">No consent history recorded.</p>
                ) : (
                  <div className="space-y-2">
                    {customer.consentHistory.map((item) => (
                      <div key={item.id} className="text-xs p-2 rounded bg-muted/30 border border-border/40">
                        <div className="flex items-center justify-between font-medium">
                          <span>{item.consentType}</span>
                          <span className={item.action === "GRANTED" ? "text-emerald-600" : "text-red-500"}>
                            {item.action === "GRANTED" ? "Granted" : "Revoked"}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Source: {item.source} • {new Date(item.createdAt).toLocaleString("en-IN")}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Delivery Addresses */}
          <Card className="border border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-primary" /> Shipping Addresses
              </CardTitle>
            </CardHeader>
            <CardContent>
              {customer.addresses.length === 0 ? (
                <p className="text-xs text-muted-foreground">No saved addresses.</p>
              ) : (
                <div className="space-y-3">
                  {customer.addresses.map((addr) => (
                    <div key={addr.id} className="p-3 rounded-lg border border-border/60 bg-muted/20 text-xs">
                      <div className="flex items-center justify-between font-semibold">
                        <span>{addr.recipientName}</span>
                        {addr.isDefault && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] bg-primary/10 text-primary">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-muted-foreground mt-1">{addr.line1}</p>
                      {addr.line2 && <p className="text-muted-foreground">{addr.line2}</p>}
                      <p className="text-muted-foreground font-medium">
                        {addr.city}, {addr.state} - {addr.pincode}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-1">Phone: {addr.phone}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Order History */}
        <div className="lg:col-span-2">
          <Card className="border border-border/60">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <ShoppingBag className="w-4 h-4 text-primary" /> Order History
              </CardTitle>
              <Link
                href={`/orders/new?customerId=${customer.id}`}
                className={buttonVariants({ variant: "outline", size: "sm", className: "h-7 text-xs" })}
              >
                Create Order
              </Link>
            </CardHeader>
            <CardContent>
              {customer.orders.length === 0 ? (
                <p className="text-xs text-muted-foreground py-6 text-center">
                  No orders placed yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/40 text-muted-foreground uppercase font-medium border-b border-border/60">
                      <tr>
                        <th className="px-3 py-2">Order</th>
                        <th className="px-3 py-2">Channel</th>
                        <th className="px-3 py-2">Status</th>
                        <th className="px-3 py-2">Payment</th>
                        <th className="px-3 py-2 text-right">Amount</th>
                        <th className="px-3 py-2 text-right">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {customer.orders.map((o) => (
                        <tr key={o.id} className="hover:bg-muted/20">
                          <td className="px-3 py-2.5 font-semibold font-mono text-primary">
                            <Link href={`/orders/${o.id}`} className="hover:underline">
                              {o.orderNumber}
                            </Link>
                          </td>
                          <td className="px-3 py-2.5">
                            <StatusBadge status={o.channel} type="channel" />
                          </td>
                          <td className="px-3 py-2.5">
                            <StatusBadge status={o.status} type="order" />
                          </td>
                          <td className="px-3 py-2.5">
                            <StatusBadge status={o.paymentStatus} type="payment" />
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono font-semibold">
                            {formatCurrency(Number(o.amountDue))}
                          </td>
                          <td className="px-3 py-2.5 text-right text-muted-foreground whitespace-nowrap">
                            {new Date(o.createdAt).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
