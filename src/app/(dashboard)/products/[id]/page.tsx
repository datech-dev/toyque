import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { getProductById } from "@/services/product.service";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { generateCode128Svg } from "@/lib/barcode/code128";
import {
  ArrowLeft,
  Edit,
  Boxes,
  Barcode as BarcodeIcon,
  Layers,
  ShoppingBag,
  Package,
  Printer,
  Tag,
} from "lucide-react";

export const dynamic = "force-dynamic";

interface ProductDetailPageProps {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{
    returnTo?: string;
  }>;
}

export default async function ProductDetailPage({
  params,
  searchParams,
}: ProductDetailPageProps) {
  const [{ id }, { returnTo }] = await Promise.all([params, searchParams]);
  const product = await getProductById(id);

  if (!product) {
    notFound();
  }

  const safeReturnTo =
    returnTo && returnTo.startsWith("/products") && !returnTo.startsWith("//")
      ? returnTo
      : "/products";
  const editHref =
    safeReturnTo !== "/products"
      ? `/products/${product.id}/edit?returnTo=${encodeURIComponent(safeReturnTo)}`
      : `/products/${product.id}/edit`;

  const primaryImage =
    product.images.find((img) => img.isPrimary)?.imageUrl ||
    product.images[0]?.imageUrl;

  const totalAvailable = product.variants.reduce((acc, v) => acc + v.availableQuantity, 0);
  const totalReserved = product.variants.reduce((acc, v) => acc + v.reservedQuantity, 0);
  const totalAllocated = product.variants.reduce((acc, v) => acc + v.allocatedQuantity, 0);
  const totalDamaged = product.variants.reduce((acc, v) => acc + v.damagedQuarantineQuantity, 0);

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      {/* Top Header Navigation */}
      <div className="flex items-center justify-between">
        <Link
          href={safeReturnTo}
          className="text-xs font-medium text-muted-foreground hover:text-foreground flex items-center gap-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Products
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href={`/barcode-labels?search=${encodeURIComponent(product.name)}`}
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "h-8 text-xs gap-1.5 border-primary/40 text-primary hover:bg-primary/10",
            })}
          >
            <Printer className="w-3.5 h-3.5" /> Print Barcode Labels
          </Link>
          <Link
            href={editHref}
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "h-8 text-xs gap-1.5",
            })}
          >
            <Edit className="w-3.5 h-3.5" /> Edit Product
          </Link>
        </div>
      </div>

      {/* Hero Overview */}
      <Card className="border border-border/60">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-6 items-start">
            {/* Gallery / Images Preview */}
            <div className="w-full md:w-72 flex-shrink-0 space-y-3">
              <div className="aspect-square relative rounded-xl overflow-hidden bg-muted/40 border border-border/80 shadow-sm">
                {primaryImage ? (
                  <Image
                    src={primaryImage}
                    alt={product.name}
                    fill
                    className="object-cover"
                    priority
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                    <ShoppingBag className="w-12 h-12 opacity-30" />
                  </div>
                )}
              </div>

              {/* Gallery Thumbnails */}
              {product.images.length > 1 && (
                <div className="grid grid-cols-4 gap-2">
                  {product.images.map((img, i) => (
                    <div
                      key={img.id || i}
                      className={`aspect-square relative rounded-lg overflow-hidden border bg-muted/30 ${
                        img.isPrimary ? "border-primary ring-2 ring-primary/20" : "border-border/60"
                      }`}
                    >
                      <Image
                        src={img.imageUrl}
                        alt={`${product.name} ${i + 1}`}
                        fill
                        className="object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Information */}
            <div className="flex-1 space-y-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20">
                  {product.category?.name || "General"}
                </span>
                {product.targetAgeGroup && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground">
                    Age: {product.targetAgeGroup}
                  </span>
                )}
                {product.material && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground">
                    Material: {product.material}
                  </span>
                )}
                {product.dimensions && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground">
                    Specs: {product.dimensions}
                  </span>
                )}
              </div>

              <h1 className="text-2xl font-bold font-heading text-foreground">
                {product.name}
              </h1>

              {product.description && (
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {product.description}
                </p>
              )}

              {/* Stock Balance Ribbon */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-border/60">
                <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-center">
                  <p className="text-[10px] font-semibold uppercase text-emerald-800 dark:text-emerald-300">Available</p>
                  <p className="text-lg font-bold font-mono text-emerald-900 dark:text-emerald-100">{totalAvailable}</p>
                </div>
                <div className="p-2.5 rounded-lg bg-yellow-500/10 border border-yellow-500/20 text-center">
                  <p className="text-[10px] font-semibold uppercase text-yellow-800 dark:text-yellow-300">Reserved (15m)</p>
                  <p className="text-lg font-bold font-mono text-yellow-900 dark:text-yellow-100">{totalReserved}</p>
                </div>
                <div className="p-2.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-center">
                  <p className="text-[10px] font-semibold uppercase text-blue-800 dark:text-blue-300">Allocated (COD)</p>
                  <p className="text-lg font-bold font-mono text-blue-900 dark:text-blue-100">{totalAllocated}</p>
                </div>
                <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-center">
                  <p className="text-[10px] font-semibold uppercase text-red-800 dark:text-red-300">Quarantine</p>
                  <p className="text-lg font-bold font-mono text-red-900 dark:text-red-100">{totalDamaged}</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Variant Matrix with Barcodes & Print Action */}
      <Card className="border border-border/60">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-heading">
              <Layers className="w-4 h-4 text-primary" /> Variant Matrix ({product.variants.length})
            </span>
            <Link
              href={`/inventory?search=${encodeURIComponent(product.name)}`}
              className="text-xs font-normal text-primary hover:underline"
            >
              Adjust Inventory Stock
            </Link>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40 text-muted-foreground uppercase font-medium border-b border-border/60">
                <tr>
                  <th className="px-3 py-2.5">SKU</th>
                  <th className="px-3 py-2.5">Variant</th>
                  <th className="px-3 py-2.5">Color / Style</th>
                  <th className="px-3 py-2.5 text-right">Cost Price</th>
                  <th className="px-3 py-2.5 text-right">Selling Price</th>
                  <th className="px-3 py-2.5 text-right">MRP</th>
                  <th className="px-3 py-2.5 text-center">Stock</th>
                  <th className="px-3 py-2.5">Code 128 Barcode</th>
                  <th className="px-3 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {product.variants.map((v) => {
                  const barcodeCode = v.barcode || v.sku;
                  let barcodeSvg = "";
                  try {
                    barcodeSvg = generateCode128Svg(barcodeCode, {
                      height: 32,
                      moduleWidth: 1.2,
                      quietZoneModules: 6,
                    });
                  } catch {
                    // non-compliant fallback
                  }

                  return (
                    <tr key={v.id} className="hover:bg-muted/20">
                      <td className="px-3 py-3 font-bold font-mono text-primary">
                        {v.sku}
                      </td>
                      <td className="px-3 py-3 font-medium text-foreground">
                        {v.variantName}
                        {v.packCount > 1 && ` (Pack of ${v.packCount})`}
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">
                        {v.color || "—"} {v.sizeOrStyle ? `/ ${v.sizeOrStyle}` : ""}
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-muted-foreground">
                        {formatCurrency(Number(v.costPrice))}
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-bold text-foreground">
                        {formatCurrency(Number(v.sellingPrice))}
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-muted-foreground">
                        {v.mrp ? formatCurrency(Number(v.mrp)) : "—"}
                      </td>
                      <td className="px-3 py-3 text-center font-mono font-bold">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] ${
                            v.availableQuantity === 0
                              ? "bg-red-500/10 text-red-600 font-bold"
                              : v.availableQuantity <= 5
                              ? "bg-amber-500/10 text-amber-700"
                              : "bg-emerald-500/10 text-emerald-700"
                          }`}
                        >
                          {v.availableQuantity} units
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-col items-start gap-1">
                          {barcodeSvg ? (
                            <div
                              dangerouslySetInnerHTML={{ __html: barcodeSvg }}
                              className="bg-white p-1 rounded border border-border/40 shadow-xs"
                            />
                          ) : (
                            <span className="font-mono text-muted-foreground">{barcodeCode}</span>
                          )}
                          <span className="text-[10px] font-mono text-muted-foreground tracking-wider">
                            {barcodeCode}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <Link
                          href={`/barcode-labels?search=${encodeURIComponent(v.sku)}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-secondary text-secondary-foreground hover:bg-secondary/80 text-[11px] font-semibold border border-border transition-colors"
                        >
                          <Tag className="w-3 h-3 text-primary" />
                          Print Label
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
