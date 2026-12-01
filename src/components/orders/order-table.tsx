import Link from "next/link";
import { formatCurrency } from "@/lib/utils";
import { OrderStatus, PaymentStatus, OrderChannel } from "@prisma/client";
import { StatusBadge } from "@/components/shared/status-badge";
import { ShoppingBag, Eye, Package, ArrowRight, Truck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

interface OrderRow {
  id: string;
  orderNumber: string;
  channel: OrderChannel;
  channelOrderId?: string | null;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  amountDue: unknown;
  shippingName: string;
  shippingPhone: string;
  shippingCity: string;
  courierName?: string | null;
  trackingNumber?: string | null;
  createdAt: Date | string;
  customer: {
    id: string;
    fullName: string;
    phone: string;
  };
  items: {
    id: string;
    quantity: number;
    packedQuantity: number;
    isPacked: boolean;
    variant: {
      sku: string;
      variantName: string;
      product?: {
        name: string;
      };
    };
  }[];
}

interface OrderTableProps {
  orders: OrderRow[];
}

export function OrderTable({ orders }: OrderTableProps) {
  if (orders.length === 0) {
    return (
      <div className="bg-card rounded-xl border border-border p-12 text-center shadow-sm">
        <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto mb-3">
          <ShoppingBag className="w-6 h-6" />
        </div>
        <h3 className="text-base font-semibold font-heading text-foreground">
          No orders found
        </h3>
        <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
          No orders match the current filter or search criteria.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs uppercase bg-muted/40 text-muted-foreground border-b border-border">
            <tr>
              <th className="py-3 px-4 font-semibold">Order</th>
              <th className="py-3 px-4 font-semibold">Channel</th>
              <th className="py-3 px-4 font-semibold">Customer &amp; Destination</th>
              <th className="py-3 px-4 font-semibold">Line Items</th>
              <th className="py-3 px-4 font-semibold text-right">Amount</th>
              <th className="py-3 px-4 font-semibold text-center">Status</th>
              <th className="py-3 px-4 font-semibold text-center">Payment</th>
              <th className="py-3 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {orders.map((order) => {
              const totalItems = order.items.reduce((sum, item) => sum + item.quantity, 0);
              const packedItems = order.items.reduce((sum, item) => sum + item.packedQuantity, 0);

              return (
                <tr key={order.id} className="hover:bg-muted/30 transition-colors group">
                  <td className="py-3.5 px-4">
                    <Link
                      href={`/orders/${order.id}`}
                      className="font-bold font-mono text-primary hover:underline text-xs"
                    >
                      {order.orderNumber}
                    </Link>
                    {order.channelOrderId && (
                      <p className="text-[11px] text-muted-foreground font-mono">
                        Ext: {order.channelOrderId}
                      </p>
                    )}
                    <p className="text-[10px] text-muted-foreground">
                      {new Date(order.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </td>

                  <td className="py-3.5 px-4">
                    <StatusBadge status={order.channel} type="channel" />
                  </td>

                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-xs text-foreground">{order.customer.fullName}</p>
                    <p className="text-[11px] text-muted-foreground">{order.shippingCity} • {order.shippingPhone}</p>
                  </td>

                  <td className="py-3.5 px-4">
                    <div className="text-xs">
                      <span className="font-medium text-foreground">{totalItems} units</span>
                      {order.status === "CONFIRMED" || order.status === "PACKED" ? (
                        <span className="text-[11px] text-muted-foreground block">
                          {packedItems}/{totalItems} packed
                        </span>
                      ) : null}
                      {order.courierName && (
                        <p className="text-[11px] text-indigo-600 dark:text-indigo-400 flex items-center gap-1 mt-0.5">
                          <Truck className="w-3 h-3" /> {order.courierName}
                        </p>
                      )}
                    </div>
                  </td>

                  <td className="py-3.5 px-4 text-right font-mono font-bold text-foreground">
                    {formatCurrency(Number(order.amountDue))}
                  </td>

                  <td className="py-3.5 px-4 text-center">
                    <StatusBadge status={order.status} type="order" />
                  </td>

                  <td className="py-3.5 px-4 text-center">
                    <StatusBadge status={order.paymentStatus} type="payment" />
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {order.status === "CONFIRMED" && (
                        <Link
                          href={`/packing?orderId=${order.id}`}
                          className={buttonVariants({
                            variant: "default",
                            size: "sm",
                            className: "h-7 px-2.5 text-xs bg-primary text-primary-foreground gap-1",
                          })}
                        >
                          <Package className="w-3 h-3" /> Pack
                        </Link>
                      )}
                      <Link
                        href={`/orders/${order.id}`}
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                          className: "h-7 px-2.5 text-xs",
                        })}
                      >
                        <Eye className="w-3 h-3 mr-1" /> View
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
