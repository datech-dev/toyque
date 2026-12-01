import { notFound } from "next/navigation";
import { getProductById, getCategories } from "@/services/product.service";
import { ProductForm } from "@/components/products/product-form";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

interface EditProductPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function EditProductPage({ params }: EditProductPageProps) {
  const { id } = await params;
  const [product, categories] = await Promise.all([
    getProductById(id),
    getCategories(),
  ]);

  if (!product) {
    notFound();
  }

  const initialData = {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description || "",
    categoryId: product.categoryId,
    targetAgeGroup: product.targetAgeGroup || "All Ages",
    material: product.material || "",
    dimensions: product.dimensions || "",
    isActive: product.isActive,
    images: product.images.map((img) => ({
      id: img.id,
      url: img.imageUrl,
      altText: img.altText,
      isPrimary: img.isPrimary,
      sortOrder: img.sortOrder,
    })),
    variants: product.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      variantName: v.variantName,
      color: v.color || "",
      sizeOrStyle: v.sizeOrStyle || "",
      packCount: v.packCount,
      costPrice: Number(v.costPrice),
      sellingPrice: Number(v.sellingPrice),
      mrp: v.mrp ? Number(v.mrp) : undefined,
      barcode: v.barcode || "",
      availableQuantity: v.availableQuantity,
      isActive: v.isActive,
    })),
  };

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <Link
        href={`/products/${product.id}`}
        className="text-xs font-medium text-muted-foreground hover:text-foreground flex items-center gap-1"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Product
      </Link>

      <div>
        <h1 className="text-xl font-bold font-heading text-foreground">
          Edit Product: {product.name}
        </h1>
        <p className="text-xs text-muted-foreground">
          Update product descriptions, specifications, pricing, and variants.
        </p>
      </div>

      <ProductForm
        categories={categories}
        initialData={initialData as any}
        isEditing={true}
      />
    </div>
  );
}
