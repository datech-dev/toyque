import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/lib/auth";
import { getPimCategoriesTree } from "@/services/pim-category.service";
import { getPimProductFull } from "@/services/pim-product.service";
import { PimProductEditor } from "@/components/products/pim-product-editor";

export const dynamic = "force-dynamic";

interface EditProductPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}

export default async function EditProductPage({
  params,
  searchParams,
}: EditProductPageProps) {
  const [{ id }, { returnTo }] = await Promise.all([params, searchParams]);
  const [session, categories, product] = await Promise.all([
    auth(),
    getPimCategoriesTree(),
    getPimProductFull(id).catch(() => null),
  ]);

  if (!product) {
    notFound();
  }

  const safeReturnTo =
    returnTo && returnTo.startsWith("/products") && !returnTo.startsWith("//")
      ? returnTo
      : "/products";
  const backToProductHref =
    safeReturnTo !== "/products"
      ? `/products/${product.id}?returnTo=${encodeURIComponent(safeReturnTo)}`
      : `/products/${product.id}`;

  const role = (session?.user as { role?: string })?.role || "STAFF";
  const canViewFinancials = role === "OWNER" || role === "ADMIN";

  return (
    <div className="p-4 sm:p-6 space-y-4 max-w-6xl mx-auto">
      <Link
        href={backToProductHref}
        className="text-xs font-medium text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Product
      </Link>

      <PimProductEditor
        categories={categories}
        initialProduct={product}
        canViewFinancials={canViewFinancials}
        returnTo={safeReturnTo}
      />
    </div>
  );
}
