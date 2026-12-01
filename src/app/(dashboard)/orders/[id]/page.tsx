import { notFound } from "next/navigation";
import Link from "next/link";
import { getOrderById } from "@/services/order.service";
import { formatCurrency } from "@/lib/utils";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import {
  ArrowLeft,
  Package,
  Truck,
  CreditCard,
  MapPin,
  FileText,
  Calendar,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { OrderStatus } from "@prisma/client";
import { OrderFulfillmentManager } from "@/components/fulfillment/order-fulfillment-manager";

export const dynamic = "force-dynamic";

interface OrderDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function OrderDetailPage({ params }: OrderDetailPageProps) {
  const { id } = await params;
  const order = await getOrderById(id);

  if (!order) {
    notFound();
  }

  const allPacked = order.items.every((i) => i.packedQuantity >= i.quantity);

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <Link
          href="/orders"
          className="text-xs font-medium text-muted-foreground hover:text-foreground flex items-center gap-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Orders
        </Link>
        <div className="flex items-center gap-2">
          {order.status === OrderStatus.CONFIRMED && (
            <Link
              href={`/packing?orderId=${order.id}`}
              className={buttonVariants({
                variant: "default",
                size: "sm",
                className: "h-8 text-xs gap-1.5 bg-primary text-primary-foreground",
              })}
            >
              <Package className="w-3.5 h-3.5" /> Scan-to-Pack
            </Link>
          )}
          <Link
            href={`/orders/${order.id}/invoice`}
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "h-8 text-xs gap-1.5",
            })}
          >
            <FileText className="w-3.5 h-3.5" /> View / Print Bill
          </Link>
        </div>
      </div>

      {/* Order Summary Header */}
      <Card className="border border-border/60">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-bold font-mono text-foreground">
                  {order.orderNumber}
                </h1>
                <StatusBadge status={order.channel} type="channel" />
                <StatusBadge status={order.status} type="order" />
                <StatusBadge status={order.paymentStatus} type="payment" />
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Placed on {new Date(order.createdAt).toLocaleString("en-IN", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
                {order.channelOrderId && ` • Channel Order ID: ${order.channelOrderId}`}
              </p>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-xs text-muted-foreground uppercase font-medium">Total Amount Due</p>
              <p className="text-2xl font-bold font-mono text-foreground mt-0.5">
                {formatCurrency(Number(order.amountDue))}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Order Items */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="border border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center justify-between">
                <span>Ordered Finished Goods</span>
                <span className="text-xs font-normal text-muted-foreground">
                  {order.items.reduce((acc, i) => acc + i.quantity, 0)} Total Units
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/40 text-muted-foreground uppercase font-medium border-b border-border/60">
                    <tr>
                      <th className="px-3 py-2">Item / SKU</th>
                      <th className="px-3 py-2 text-center">Ordered</th>
                      <th className="px-3 py-2 text-center">Packed</th>
                      <th className="px-3 py-2 text-right">Price</th>
                      <th className="px-3 py-2 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {order.items.map((item) => (
                      <tr key={item.id} className="hover:bg-muted/20">
                        <td className="px-3 py-3">
                          <p className="font-semibold text-foreground">
                            {item.variant.product?.name || "Product"}
                          </p>
                          <p className="text-[11px] text-muted-foreground font-mono">
                            SKU: {item.variant.sku}
                            {item.variant.variantName && ` • ${item.variant.variantName}`}
                          </p>
                        </td>
                        <td className="px-3 py-3 text-center font-semibold font-mono">
                          {item.quantity}
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                              item.packedQuantity >= item.quantity
                                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                : "bg-amber-500/10 text-amber-700 dark:text-amber-300"
                            }`}
                          >
                            {item.packedQuantity} / {item.quantity}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-muted-foreground">
                          {formatCurrency(Number(item.sellingPriceSnapshot))}
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-semibold text-foreground">
                          {formatCurrency(Number(item.sellingPriceSnapshot) * item.quantity)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Financial Calculation Breakdown */}
              <div className="mt-4 pt-4 border-t border-border/60 space-y-1.5 text-xs">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span className="font-mono">{formatCurrency(Number(order.subtotalAmount))}</span>
                </div>
                {Number(order.discountAmount) > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Discount</span>
                    <span className="font-mono">-{formatCurrency(Number(order.discountAmount))}</span>
                  </div>
                )}
                <div className="flex justify-between text-muted-foreground">
                  <span>Shipping Freight</span>
                  <span className="font-mono">{formatCurrency(Number(order.shippingAmount))}</span>
                </div>
                <div className="flex justify-between font-bold text-foreground text-sm pt-2 border-t border-border/40">
                  <span>Net Payable</span>
                  <span className="font-mono">{formatCurrency(Number(order.amountDue))}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Fulfillment & Courier Dispatch Info */}
          <Card className="border border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-primary" /> Courier &amp; Dispatch Tracking
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs space-y-3">
              <OrderFulfillmentManager
                orderId={order.id}
                orderNumber={order.orderNumber}
                courierName={order.courierName}
                trackingNumber={order.trackingNumber}
                trackingUrl={(order as any).trackingUrl}
                shippingLabelUrl={order.shippingLabelUrl}
                status={order.status}
                dispatchedAt={order.dispatchedAt ? new Date(order.dispatchedAt).toISOString() : null}
              />
            </CardContent>
          </Card>
        </div>

        {/* Right Col: Customer & Shipping Details */}
        <div className="space-y-6">
          <Card className="border border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-primary" /> Delivery Snapshot
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs space-y-2">
              <p className="font-semibold text-foreground text-sm">{order.shippingName}</p>
              <p className="text-muted-foreground font-mono">{order.shippingPhone}</p>
              <div className="pt-2 text-muted-foreground space-y-0.5 border-t border-border/40">
                <p>{order.shippingAddressLine1}</p>
                {order.shippingAddressLine2 && <p>{order.shippingAddressLine2}</p>}
                <p className="font-medium text-foreground">
                  {order.shippingCity}, {order.shippingState} - {order.shippingPincode}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-primary" /> Payment Transactions
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs space-y-3">
              {order.payments.length === 0 ? (
                <p className="text-muted-foreground italic">No payment record found.</p>
              ) : (
                order.payments.map((p) => (
                  <div key={p.id} className="p-3 rounded-lg border border-border/40 bg-muted/20 space-y-1.5">
                    <div className="flex justify-between font-semibold">
                      <span>Provider: {p.provider}</span>
                      <span className="font-mono">{formatCurrency(Number(p.amount))}</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>Status: {p.status}</span>
                      <span>{new Date(p.createdAt).toLocaleDateString("en-IN")}</span>
                    </div>
                    {p.providerTransactionId && (
                      <p className="text-[10px] text-muted-foreground font-mono truncate">
                        ID: {p.providerTransactionId}
                      </p>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
