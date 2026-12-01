import { getCategories } from "@/services/product.service";
import { ProductForm } from "@/components/products/product-form";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "New Product | Ruha Aura",
};

export default async function NewProductPage() {
  const categories = await getCategories();

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <Link
        href="/products"
        className="text-xs font-medium text-muted-foreground hover:text-foreground flex items-center gap-1"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Products
      </Link>

      <div>
        <h1 className="text-xl font-bold font-heading text-foreground">
          Add New Finished Good
        </h1>
        <p className="text-xs text-muted-foreground">
          Register a new toy, hair accessory, or jewellery product into your retail catalog.
        </p>
      </div>

      <ProductForm categories={categories} />
    </div>
  );
}
