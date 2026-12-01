import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { RuhaAuraBill, BillData } from "@/components/billing/ruha-aura-bill";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Tax Invoice & Bill | Ruha Aura",
  description: "Official printable invoice and customer receipt",
};

interface OrderInvoicePageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function OrderInvoicePage({ params }: OrderInvoicePageProps) {
  const { id } = await params;

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      customer: true,
      payments: true,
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

  const primaryPayment = order.payments[0];

  const address = order.shippingAddressLine1
    ? `${order.shippingAddressLine1}, ${order.shippingCity || ""} ${order.shippingState || ""} - ${order.shippingPincode || ""}`
    : undefined;

  const billItems = order.items.map((it, idx) => ({
    id: it.id,
    productName: it.variant.product.name,
    variantName: it.variant.variantName,
    sku: it.variant.sku,
    barcode: it.variant.barcode,
    quantity: it.quantity,
    unitPrice: Number(it.sellingPriceSnapshot),
    totalPrice: Number(it.sellingPriceSnapshot) * it.quantity,
  }));

  const billData: BillData = {
    orderNumber: order.orderNumber,
    createdAt: order.createdAt,
    customerName: order.customer.fullName || order.shippingName || "Customer",
    customerPhone: order.customer.phone || order.shippingPhone,
    shippingAddress: address,
    channel: order.channel,
    paymentMethod: primaryPayment?.provider || "PAID",
    paymentNumber: primaryPayment?.paymentNumber,
    subtotal: Number(order.subtotalAmount),
    discount: Number(order.discountAmount),
    shipping: Number(order.shippingAmount),
    total: Number(order.totalAmount),
    items: billItems,
  };

  return (
    <div className="p-4 sm:p-6">
      <RuhaAuraBill
        bill={billData}
        showBackLink
        backHref={`/orders/${order.id}`}
        backLabel="Back to Order Details"
      />
    </div>
  );
}

