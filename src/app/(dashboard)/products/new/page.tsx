import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/lib/auth";
import { getPimCategoriesTree } from "@/services/pim-category.service";
import { PimProductEditor } from "@/components/products/pim-product-editor";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "New PIM Product | Toyque",
};

export default async function NewProductPage() {
  const [session, categories] = await Promise.all([
    auth(),
    getPimCategoriesTree(),
  ]);
  const role = (session?.user as { role?: string })?.role || "STAFF";
  const canViewFinancials = role === "OWNER" || role === "ADMIN";

  return (
    <div className="p-4 sm:p-6 space-y-4 max-w-6xl mx-auto">
      <Link
        href="/products"
        className="text-xs font-medium text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Products
      </Link>

      <PimProductEditor
        categories={categories}
        canViewFinancials={canViewFinancials}
      />
    </div>
  );
}
