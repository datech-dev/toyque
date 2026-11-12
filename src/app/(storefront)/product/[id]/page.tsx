import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getStorefrontProduct, getRelatedProducts } from "@/services/storefront.service";
import { ProductDetailView } from "@/components/storefront/product-detail-view";

export const dynamic = "force-dynamic";

interface ProductPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { id } = await params;
  const product = await getStorefrontProduct(id);

  if (!product) {
    return {
      title: "Garment Not Found | AAZHI",
    };
  }

  return {
    title: `${product.name} | AAZHI Luxury Atelier`,
    description: product.description || `Handcrafted ${product.name} in pure silk from AAZHI Designer Studio Chennai.`,
    openGraph: {
      title: `${product.name} | AAZHI`,
      description: product.description || undefined,
      images: product.primaryImage ? [{ url: product.primaryImage }] : [],
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params;
  const product = await getStorefrontProduct(id);

  if (!product) {
    notFound();
  }

  const relatedProducts = await getRelatedProducts(product.id, product.categoryId, 4);

  // Structured Data (JSON-LD) for SEO
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: product.primaryImage,
    description: product.description,
    sku: product.sku,
    offers: {
      "@type": "Offer",
      price: product.salePrice || product.price,
      priceCurrency: "INR",
      availability: product.availableQuantity > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: {
        "@type": "Organization",
        name: "AAZHI Designer Studio",
      },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetailView product={product} relatedProducts={relatedProducts} />
    </>
  );
}

