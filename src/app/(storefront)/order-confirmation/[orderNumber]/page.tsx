import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";
import { CheckCircle2, Truck, ArrowRight, Phone, FileText } from "lucide-react";

export const dynamic = "force-dynamic";

interface OrderConfirmationPageProps {
  params: Promise<{ orderNumber: string }>;
}

export default async function OrderConfirmationPage({ params }: OrderConfirmationPageProps) {
  const { orderNumber } = await params;

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: {
      customer: true,
      items: {
        include: {
          variant: {
            include: {
              product: true,
            },
          },
        },
      },
    },
  });

  if (!order) {
    notFound();
  }

  return (
    <div className="bg-[#FDFBF7] min-h-screen py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-xl border border-border/60 p-8 sm:p-12 shadow-sm text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <div>
            <span className="text-xs uppercase tracking-[0.3em] text-[#9A6B00] font-semibold font-sans block mb-1">
              Thank You
            </span>
            <h1 className="font-heading text-3xl sm:text-4xl font-normal text-foreground">
              Order Confirmed
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 mt-2">
              Your Ruha Aura order has been placed successfully and is being prepped for dispatch.
            </p>
          </div>

          {/* Order Ref Box */}
          <div className="p-4 bg-stone-100/80 rounded-lg border border-border/40 inline-block text-center">
            <span className="text-[11px] text-stone-500 uppercase tracking-wider block">
              Order Reference Number
            </span>
            <span className="font-mono text-xl font-bold text-primary">
              {order.orderNumber}
            </span>
          </div>

          {/* Summary Box */}
          <div className="border-t border-b border-border/60 py-6 text-left space-y-4 text-xs">
            <h2 className="font-semibold text-sm text-foreground font-heading">
              Order Line Items
            </h2>
            <div className="divide-y divide-border/40">
              {order.items.map((item) => (
                <div key={item.id} className="py-2.5 flex justify-between items-center">
                  <div>
                    <span className="font-medium text-foreground">
                      {item.variant.product.name} ({item.variant.variantName})
                    </span>
                    <span className="text-stone-500 block text-[11px]">
                      Qty: {item.quantity}
                    </span>
                  </div>
                  <span className="font-mono font-semibold text-foreground">
                    {formatCurrency(Number(item.sellingPriceSnapshot) * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-border/60 flex justify-between text-sm font-bold text-foreground">
              <span>Total Amount</span>
              <span className="font-mono text-primary">{formatCurrency(Number(order.amountDue))}</span>
            </div>

            <div className="pt-2 text-[11px] text-stone-500">
              <strong className="text-foreground">Delivery Address: </strong>
              {order.shippingName} • {order.shippingAddressLine1}, {order.shippingCity}, {order.shippingState} - {order.shippingPincode}
            </div>
          </div>

          {/* Action Links */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href={`/order-invoice/${order.orderNumber}`}
              target="_blank"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#460329] text-white px-6 py-3 text-xs font-semibold tracking-widest uppercase rounded hover:bg-[#32021d] transition-colors shadow"
            >
              <FileText className="w-4 h-4" />
              <span>Download Invoice (PDF)</span>
            </Link>

            <Link
              href={`/track-order?order=${order.orderNumber}&phone=${order.shippingPhone}`}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 border border-border bg-white text-foreground px-6 py-3 text-xs font-semibold tracking-widest uppercase rounded hover:bg-stone-50 transition-colors shadow-2xs"
            >
              <Truck className="w-4 h-4" />
              <span>Track Order</span>
            </Link>

            <Link
              href="/shop"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 border border-border text-foreground px-6 py-3 text-xs font-semibold tracking-widest uppercase rounded hover:bg-stone-100 transition-colors"
            >
              <span>Continue Shopping</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="pt-4 text-xs text-stone-500 flex items-center justify-center gap-1.5">
            <Phone className="w-3.5 h-3.5" />
            <span>Questions regarding this order? Contact Ruha Aura concierge: +91 98765 43210</span>
          </div>
        </div>
      </div>
    </div>
  );
}
