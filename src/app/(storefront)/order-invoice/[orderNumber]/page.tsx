import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { RuhaAuraBill, BillData } from "@/components/billing/ruha-aura-bill";
import Link from "next/link";
import { ShieldAlert, ArrowLeft, Lock } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Official Tax Invoice | Ruha Aura",
  description: "Official customer tax invoice and printable order receipt",
};

interface OrderInvoicePageProps {
  params: Promise<{
    orderNumber: string;
  }>;
  searchParams: Promise<{
    contact?: string;
    token?: string;
  }>;
}

export default async function CustomerOrderInvoicePage({
  params,
  searchParams,
}: OrderInvoicePageProps) {
  const { orderNumber } = await params;
  const { contact } = await searchParams;

  const order = await prisma.order.findUnique({
    where: { orderNumber },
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

  // --- Strict Customer Ownership Verification ---
  const session = await auth();
  const user = session?.user as { email?: string; role?: string; id?: string } | undefined;
  const isStaff = user?.role && ["OWNER", "ADMIN", "STAFF"].includes(user.role);

  let isAuthorized = false;

  if (isStaff) {
    isAuthorized = true;
  } else if (user?.email) {
    const userEmail = user.email.toLowerCase().trim();
    if (
      order.customer?.email?.toLowerCase().trim() === userEmail
    ) {
      isAuthorized = true;
    }
  }

  // Fallback verification via contact (phone/email provided during order checkout)
  if (!isAuthorized && contact) {
    const cleanContact = contact.trim().toLowerCase().replace(/[\s\+\-]/g, "");
    const orderPhone = (order.customer?.phone || order.shippingPhone || "").replace(/[\s\+\-]/g, "");
    const orderEmail = (order.customer?.email || "").toLowerCase().trim();

    if (
      (orderPhone && (orderPhone.endsWith(cleanContact) || cleanContact.endsWith(orderPhone))) ||
      (orderEmail && orderEmail === cleanContact)
    ) {
      isAuthorized = true;
    }
  }

  if (!isAuthorized) {
    return (
      <div className="bg-[#FAF8F4] min-h-[70vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-[#ebdcd0] p-8 text-center shadow-sm space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto border border-amber-200">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="font-serif text-2xl text-[#2c1620]">Protected Invoice</h1>
          <p className="text-xs text-[#8c6e61] leading-relaxed">
            Invoices contain sensitive customer information. To access this invoice, please sign in
            with the account associated with order <strong>{order.orderNumber}</strong>.
          </p>
          <div className="pt-2 space-y-2">
            <Link
              href={`/login?callbackUrl=/order-invoice/${order.orderNumber}`}
              className="w-full py-2.5 px-4 text-xs font-semibold tracking-wider uppercase text-white bg-[#460329] rounded-xl hover:bg-[#6c2348] transition-colors block text-center shadow-xs"
            >
              Sign In to View Invoice
            </Link>
            <Link
              href={`/track-order?order=${order.orderNumber}`}
              className="text-xs text-[#8b3e55] hover:underline block pt-1"
            >
              Verify via Track Order &rarr;
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const primaryPayment = order.payments[0];

  const address = order.shippingAddressLine1
    ? `${order.shippingAddressLine1}, ${order.shippingAddressLine2 ? order.shippingAddressLine2 + ", " : ""}${order.shippingCity || ""} ${order.shippingState || ""} - ${order.shippingPincode || ""}`
    : undefined;

  const billItems = order.items.map((it) => ({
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
    customerName: order.customer.fullName || order.shippingName || "Valued Customer",
    customerPhone: order.customer.phone || order.shippingPhone,
    shippingAddress: address,
    channel: order.channel,
    paymentMethod: primaryPayment?.provider || "ONLINE_PREPAID",
    paymentNumber: primaryPayment?.paymentNumber,
    subtotal: Number(order.subtotalAmount),
    discount: Number(order.discountAmount),
    shipping: Number(order.shippingAmount),
    total: Number(order.totalAmount),
    items: billItems,
  };

  return (
    <div className="bg-[#FAF8F4] min-h-screen py-8 sm:py-12 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-4">
        {/* Navigation Bar */}
        <div className="print:hidden flex items-center justify-between pb-2 border-b border-[#ebdcd0]">
          <Link
            href="/account"
            className="text-xs font-medium text-[#8c6e61] hover:text-[#460329] flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to My Account</span>
          </Link>
          <span className="text-xs text-[#8c6e61]">
            Order: <strong className="font-mono text-[#2c1620]">{order.orderNumber}</strong>
          </span>
        </div>

        {/* Printable Official Tax Invoice */}
        <RuhaAuraBill
          bill={billData}
          showBackLink={false}
        />
      </div>
    </div>
  );
}

