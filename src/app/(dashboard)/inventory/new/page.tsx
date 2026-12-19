import { prisma } from "@/lib/prisma";
import { ACTIVE_MASTER_VARIANT_WHERE } from "@/lib/pim/catalog-scope";
import { StockIntakeForm } from "@/components/inventory/stock-intake-form";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Create Purchase Order & Stock Intake | Toyque",
};

export default async function NewInventoryItemPage() {
  const variants = await prisma.productVariant.findMany({
    where: ACTIVE_MASTER_VARIANT_WHERE,
    select: {
      id: true,
      sku: true,
      barcode: true,
      variantName: true,
      availableQuantity: true,
      reorderThreshold: true,
      costPrice: true,
      sellingPrice: true,
      product: {
        select: {
          name: true,
          category: { select: { name: true } },
          images: {
            orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
            take: 1,
            select: { imageUrl: true },
          },
        },
      },
    },
    orderBy: [{ product: { name: "asc" } }, { sku: "asc" }],
  });

  const formattedVariants = variants.map((v) => ({
    id: v.id,
    sku: v.sku,
    barcode: v.barcode || "",
    productName: v.product.name,
    variantName: v.variantName,
    name: `${v.product.name} - ${v.variantName}`,
    categoryName: v.product.category?.name || "Uncategorized",
    imageUrl: v.product.images[0]?.imageUrl || "/products/catalog/placeholder.webp",
    stock: v.availableQuantity,
    reorderThreshold: v.reorderThreshold,
    costPrice: Number(v.costPrice || 0),
    sellingPrice: Number(v.sellingPrice || 0),
  }));

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <Link
            href="/inventory"
            className="text-xs font-medium text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Inventory Hub
          </Link>
          <h1 className="text-xl sm:text-2xl font-bold font-heading text-foreground">
            Create Purchase Order &amp; Stock Intake
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Search your product catalog, add multiple products to a purchase order, or record stock adjustments.
          </p>
        </div>
      </div>

      <StockIntakeForm variants={formattedVariants} />
    </div>
  );
}
