import { prisma } from "@/lib/prisma";
import { ACTIVE_MASTER_VARIANT_WHERE } from "@/lib/pim/catalog-scope";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ManualOrderForm } from "@/components/orders/manual-order-form";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "New Order | Toyque",
};

interface NewOrderPageProps {
  searchParams: Promise<{
    customerId?: string;
  }>;
}

export default async function NewOrderPage({ searchParams }: NewOrderPageProps) {
  const params = await searchParams;

  const [customers, variants] = await Promise.all([
    prisma.customer.findMany({
      select: {
        id: true,
        fullName: true,
        phone: true,
        addresses: {
          select: {
            recipientName: true,
            phone: true,
            line1: true,
            line2: true,
            city: true,
            state: true,
            pincode: true,
            isDefault: true,
          },
        },
      },
      orderBy: { fullName: "asc" },
    }),
    prisma.productVariant.findMany({
      where: ACTIVE_MASTER_VARIANT_WHERE,
      select: {
        id: true,
        sku: true,
        variantName: true,
        sellingPrice: true,
        availableQuantity: true,
        product: {
          select: { name: true },
        },
      },
      orderBy: { sku: "asc" },
    }),
  ]);

  const formattedVariants = variants.map((v) => ({
    id: v.id,
    sku: v.sku,
    name: `${v.product.name} - ${v.variantName} (${v.sku})`,
    price: Number(v.sellingPrice),
    stock: v.availableQuantity,
  }));

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <Link
        href="/orders"
        className="text-xs font-medium text-muted-foreground hover:text-foreground flex items-center gap-1"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Orders
      </Link>

      <div>
        <h1 className="text-xl font-bold font-heading text-foreground">
          Create Manual Retail Order
        </h1>
        <p className="text-xs text-muted-foreground">
          Book offline orders for Instagram DM, WhatsApp concierge enquiries, or manual walk-ins.
        </p>
      </div>

      <ManualOrderForm
        customers={customers}
        variants={formattedVariants}
        preselectedCustomerId={params.customerId}
      />
    </div>
  );
}
