import { prisma } from "@/lib/prisma";
import { ACTIVE_MASTER_VARIANT_WHERE } from "@/lib/pim/catalog-scope";
import { StockIntakeForm } from "@/components/inventory/stock-intake-form";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Stock Intake | Toyque",
};

export default async function NewInventoryItemPage() {
  const variants = await prisma.productVariant.findMany({
    where: ACTIVE_MASTER_VARIANT_WHERE,
    select: {
      id: true,
      sku: true,
      variantName: true,
      availableQuantity: true,
      product: {
        select: { name: true },
      },
    },
    orderBy: { sku: "asc" },
  });

  const formattedVariants = variants.map((v) => ({
    id: v.id,
    sku: v.sku,
    name: `${v.product.name} - ${v.variantName}`,
    stock: v.availableQuantity,
  }));

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <Link
        href="/inventory"
        className="text-xs font-medium text-muted-foreground hover:text-foreground flex items-center gap-1"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Inventory
      </Link>

      <div>
        <h1 className="text-xl font-bold font-heading text-foreground">
          Stock Intake &amp; Inventory Adjustments
        </h1>
        <p className="text-xs text-muted-foreground">
          Receive purchase orders or adjust inventory counts and record damaged quarantine write-offs.
        </p>
      </div>

      <StockIntakeForm variants={formattedVariants} />
    </div>
  );
}
