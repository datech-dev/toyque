import Link from "next/link";
import { formatCurrency } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import {
  Phone,
  MessageSquare,
  MapPin,
  Eye,
  Plus,
  Users,
  CheckCircle2,
  Sparkles,
} from "lucide-react";

interface CustomerWithDetails {
  id: string;
  fullName: string;
  phone: string;
  whatsappNumber: string | null;
  email: string | null;
  transactionalOptIn: boolean;
  marketingOptIn: boolean;
  vipCommunityJoined: boolean;
  isBulkBuyer?: boolean;
  totalOrders: number;
  lifetimeValue: unknown;
  addresses: {
    city: string;
    state: string;
  }[];
  _count?: {
    orders: number;
  };
}

interface CustomerListTableProps {
  customers: CustomerWithDetails[];
}

export function CustomerListTable({ customers }: CustomerListTableProps) {
  if (customers.length === 0) {
    return (
      <div className="bg-card rounded-xl border border-border p-12 text-center shadow-sm">
        <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto mb-3">
          <Users className="w-6 h-6" />
        </div>
        <h3 className="text-base font-semibold font-heading text-foreground">
          No customers found
        </h3>
        <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
          No customer records match the current filter or search criteria.
        </p>
        <div className="mt-4">
          <Link
            href="/customers/new"
            className={buttonVariants({
              variant: "default",
              className: "bg-primary text-primary-foreground hover:bg-primary/90",
            })}
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Add Customer
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs uppercase bg-muted/40 text-muted-foreground border-b border-border">
            <tr>
              <th className="py-3 px-4 font-semibold">Customer</th>
              <th className="py-3 px-4 font-semibold">Contact</th>
              <th className="py-3 px-4 font-semibold">Consent &amp; VIP</th>
              <th className="py-3 px-4 font-semibold">Location</th>
              <th className="py-3 px-4 font-semibold text-center">Orders</th>
              <th className="py-3 px-4 font-semibold text-right">Lifetime Value</th>
              <th className="py-3 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {customers.map((customer) => {
              const defaultAddr = customer.addresses[0];
              const whatsappClean = customer.whatsappNumber?.replace(/[^0-9]/g, "") || customer.phone?.replace(/[^0-9]/g, "");
              const formattedWA = whatsappClean && !whatsappClean.startsWith("91") && whatsappClean.length === 10
                ? `91${whatsappClean}`
                : whatsappClean;

              return (
                <tr
                  key={customer.id}
                  className="hover:bg-muted/30 transition-colors group"
                >
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center flex-shrink-0 text-sm font-heading border border-primary/20">
                        {customer.fullName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <Link
                          href={`/customers/${customer.id}`}
                          className="font-semibold text-foreground hover:text-primary transition-colors flex items-center gap-1.5"
                        >
                          {customer.fullName}
                        </Link>
                        {customer.email && (
                          <p className="text-[11px] text-muted-foreground">{customer.email}</p>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <a
                        href={`tel:${customer.phone}`}
                        className="w-7 h-7 rounded-md bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
                        title={`Call ${customer.phone}`}
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </a>

                      {formattedWA && (
                        <a
                          href={`https://wa.me/${formattedWA}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-7 h-7 rounded-md bg-emerald-50 text-emerald-600 hover:bg-emerald-100 flex items-center justify-center transition-colors"
                          title={`WhatsApp (${customer.whatsappNumber || customer.phone})`}
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                        </a>
                      )}

                      <span className="text-xs text-muted-foreground ml-1">
                        {customer.phone}
                      </span>
                    </div>
                  </td>

                  <td className="py-3.5 px-4 text-xs">
                    <div className="flex items-center gap-1.5">
                      {customer.transactionalOptIn && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                          Transactional
                        </span>
                      )}
                      {customer.marketingOptIn && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-500/10 text-blue-700 dark:text-blue-300">
                          Marketing
                        </span>
                      )}
                      {customer.vipCommunityJoined && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 flex items-center gap-0.5">
                          <Sparkles className="w-2.5 h-2.5" /> VIP
                        </span>
                      )}
                      {customer.isBulkBuyer && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20">
                          Bulk Buyer
                        </span>
                      )}
                      {!customer.transactionalOptIn && !customer.marketingOptIn && !customer.isBulkBuyer && (
                        <span className="text-muted-foreground/60">—</span>
                      )}
                    </div>
                  </td>

                  <td className="py-3.5 px-4 text-xs text-muted-foreground">
                    {defaultAddr ? (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                        {defaultAddr.city}, {defaultAddr.state}
                      </span>
                    ) : (
                      <span className="text-muted-foreground/60">—</span>
                    )}
                  </td>

                  <td className="py-3.5 px-4 text-center">
                    <span className="font-semibold text-foreground">
                      {customer.totalOrders || customer._count?.orders || 0}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-right font-semibold font-heading text-foreground">
                    {formatCurrency(Number(customer.lifetimeValue || 0))}
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <Link
                        href={`/customers/${customer.id}`}
                        className={buttonVariants({
                          variant: "ghost",
                          size: "sm",
                          className: "h-8 px-2.5 text-xs",
                        })}
                      >
                        <Eye className="w-3.5 h-3.5 mr-1" />
                        View
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
