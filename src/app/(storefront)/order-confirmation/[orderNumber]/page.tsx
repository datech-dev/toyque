import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";
import { CheckCircle2, Package, Truck, ArrowRight, Phone } from "lucide-react";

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
      items: true,
      delivery: true,
    },
  });

  if (!order) {
    notFound();
  }

  return (
    <div className="bg-[#F5F0E8] min-h-screen py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-xl border border-[#927B6B]/20 p-8 sm:p-12 shadow-sm text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <div>
            <span className="text-xs uppercase tracking-[0.3em] text-[#713D45] font-semibold font-sans block mb-1">
              Thank You
            </span>
            <h1 className="font-heading text-3xl sm:text-4xl font-normal text-[#352A24]">
              Order Confirmed
            </h1>
            <p className="text-xs sm:text-sm text-[#806C59] mt-2">
              Your bespoke creation has been received at our Chennai atelier.
            </p>
          </div>

          {/* Order Ref Box */}
          <div className="p-4 bg-[#E9DFD1]/50 rounded-lg border border-[#927B6B]/20 inline-block text-center">
            <span className="text-[11px] text-[#806C59] uppercase tracking-wider block">
              Order Reference
            </span>
            <span className="font-heading text-xl font-bold text-[#713D45]">
              {order.orderNumber}
            </span>
          </div>

          {/* Summary Box */}
          <div className="border-t border-b border-[#927B6B]/15 py-6 text-left space-y-4 text-xs">
            <h2 className="font-semibold text-sm text-[#352A24] font-heading">
              Order Details
            </h2>
            <div className="divide-y divide-[#927B6B]/10">
              {order.items.map((item) => (
                <div key={item.id} className="py-2.5 flex justify-between items-center">
                  <div>
                    <span className="font-medium text-[#352A24]">{item.description}</span>
                    <span className="text-[#806C59] block text-[11px]">Qty: {item.quantity}</span>
                  </div>
                  <span className="font-semibold text-[#713D45]">
                    {formatCurrency(Number(item.totalPrice))}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[#927B6B]/15 flex justify-between text-sm font-heading font-bold text-[#352A24]">
              <span>Total Amount</span>
              <span className="text-[#713D45]">{formatCurrency(Number(order.total))}</span>
            </div>

            {order.delivery?.address && (
              <div className="pt-2 text-[11px] text-[#806C59]">
                <strong className="text-[#352A24]">Shipping To: </strong>
                {order.customer.fullName} • {order.delivery.address}
              </div>
            )}
          </div>

          {/* Action Links */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href={`/track-order?order=${order.orderNumber}&phone=${order.customer.phone || ""}`}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#713D45] text-white px-6 py-3 text-xs font-semibold tracking-widest uppercase rounded hover:bg-[#713D45]/90 transition-colors shadow"
            >
              <Truck className="w-4 h-4" />
              <span>Track Production Status</span>
            </Link>

            <Link
              href="/shop"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 border border-[#352A24] text-[#352A24] px-6 py-3 text-xs font-semibold tracking-widest uppercase rounded hover:bg-[#352A24] hover:text-white transition-colors"
            >
              <span>Continue Shopping</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="pt-4 text-xs text-[#806C59] flex items-center justify-center gap-1.5">
            <Phone className="w-3.5 h-3.5" />
            <span>Questions regarding this order? Contact atelier concierge: +91 98765 43210</span>
          </div>
        </div>
      </div>
    </div>
  );
}

