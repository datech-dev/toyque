import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getStorefrontProductById, getStorefrontProducts } from "@/services/storefront.service";
import { getApprovedProductReviews } from "@/services/review.service";
import { ProductDetailView } from "@/components/storefront/product-detail-view";
import { ProductReviewsSection } from "@/components/storefront/product-reviews-section";
import { RecentlyViewedProducts } from "@/components/storefront/recently-viewed-products";
import { ProductPimDetails } from "@/components/storefront/product-pim-details";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

interface ProductPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { id } = await params;
  try {
    const product = await getStorefrontProductById(id);
    const minVariant = product.variants[0];
    const primaryImg = product.images[0]?.imageUrl;

    const canonicalPath = `/product/${product.slug || product.id}`;
    return {
      title: `${product.name} | Toyque`,
      description: product.description || `Safe, thoughtful ${product.name} from Toyque.`,
      alternates: {
        canonical: canonicalPath,
      },
      openGraph: {
        title: `${product.name} | Toyque`,
        description: product.description || undefined,
        images: primaryImg ? [{ url: primaryImg }] : [],
      },
    };
  } catch {
    return {
      title: "Product Not Found | Toyque",
    };
  }
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params;
  let rawProduct: any;
  try {
    rawProduct = await getStorefrontProductById(id);
  } catch {
    notFound();
  }

  const [relatedResult, reviewSummary, whatsappRow, phoneRow, thresholdRow, rateRow, codRow] = await Promise.all([
    getStorefrontProducts({
      categorySlug: rawProduct.category.slug,
      inStockOnly: true,
      pageSize: 5,
    }),
    getApprovedProductReviews(rawProduct.id),
    prisma.businessSetting.findUnique({ where: { key: "contact_whatsapp" } }),
    prisma.businessSetting.findUnique({ where: { key: "phone" } }),
    prisma.businessSetting.findUnique({ where: { key: "free_shipping_threshold" } }),
    prisma.businessSetting.findUnique({ where: { key: "standard_shipping_charge" } }),
    prisma.businessSetting.findUnique({ where: { key: "cod_enabled" } }),
  ]);

  const rawWhatsapp = whatsappRow?.value && whatsappRow.value !== "+910000000000"
    ? whatsappRow.value
    : phoneRow?.value || "918220431210";
  const cleanWhatsapp = rawWhatsapp.replace(/\D/g, "");
  const businessWhatsappNumber = cleanWhatsapp.length === 10 ? `91${cleanWhatsapp}` : cleanWhatsapp || "918220431210";

  const shippingRules = {
    freeThreshold: Number(thresholdRow?.value || 499),
    standardCharge: Number(rateRow?.value || 50),
    codEnabled: codRow?.value !== "false",
  };

  const relatedProducts = relatedResult.products
    .filter((p) => p.id !== rawProduct.id)
    .slice(0, 4)
    .map((p: any) => {
      const minVariant = p.variants[0];
      const totalStock = p.variants.reduce((sum: number, v: any) => sum + v.availableQuantity, 0);
      return {
        id: p.id,
        sku: minVariant?.sku || p.slug,
        name: p.name,
        price: minVariant ? Number(minVariant.sellingPrice) : 0,
        salePrice: minVariant?.mrp ? Number(minVariant.mrp) : null,
        availableQuantity: totalStock,
        category: p.category ? { name: p.category.name, slug: p.category.slug } : null,
        primaryImage: p.images[0]?.imageUrl || "/products/catalog/placeholder.webp",
        secondaryImage: p.images[1]?.imageUrl || p.images[0]?.imageUrl || null,
        variants: p.variants.map((v: any) => ({
          id: v.id,
          name: v.variantName,
          stock: v.availableQuantity,
          size: v.sizeOrStyle,
        })),
      };
    });

  const minVariant = rawProduct.variants[0];
  const totalStock = rawProduct.variants.reduce((sum: number, v: any) => sum + v.availableQuantity, 0);

  const product = {
    id: rawProduct.id,
    sku: minVariant?.sku || rawProduct.slug,
    name: rawProduct.name,
    description: rawProduct.description,
    price: minVariant ? Number(minVariant.sellingPrice) : 0,
    salePrice: minVariant?.mrp ? Number(minVariant.mrp) : null,
    availableQuantity: totalStock,
    category: rawProduct.category ? { name: rawProduct.category.name, slug: rawProduct.category.slug } : null,
    material: rawProduct.material,
    dimensions: rawProduct.dimensions,
    targetAgeGroup: rawProduct.targetAgeGroup,
    primaryImage: rawProduct.images[0]?.imageUrl || "/products/catalog/placeholder.webp",
    images: rawProduct.images.map((img: any) => ({ url: img.imageUrl, altText: img.altText })),
    variants: rawProduct.variants.map((v: any) => ({
      id: v.id,
      sku: v.sku,
      name: v.variantName,
      color: v.color,
      size: v.sizeOrStyle,
      packCount: v.packCount,
      price: Number(v.sellingPrice),
      stock: v.availableQuantity,
    })),
  };

  // Structured Data (JSON-LD) for SEO
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: product.primaryImage,
    description: product.description,
    sku: product.sku,
    brand: {
      "@type": "Brand",
      name: rawProduct.brand || "Toyque",
    },
    ...(reviewSummary.count > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: reviewSummary.averageRating,
            reviewCount: reviewSummary.count,
          },
        }
      : {}),
    offers: {
      "@type": "Offer",
      price: product.price,
      priceCurrency: "INR",
      availability: product.availableQuantity > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: {
        "@type": "Organization",
        name: "Toyque",
      },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetailView
        product={product}
        relatedProducts={relatedProducts}
        whatsappPhone={businessWhatsappNumber}
        shippingRules={shippingRules}
      />
      <div className="bg-[#FAF8F4] pb-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ProductPimDetails
            highlights={rawProduct.highlights || []}
            boxContents={rawProduct.boxContents || []}
            warrantySummary={rawProduct.warrantySummary}
            isStem={rawProduct.isStem}
            countryOfOrigin={rawProduct.countryOfOrigin}
            brand={rawProduct.brand}
            assemblyRequirement={rawProduct.assemblyRequirement}
            pieceCount={rawProduct.pieceCount}
            dynamicSpecs={(rawProduct.attributeValues || []).map((av: any) => ({
              label: av.attribute.label,
              unit: av.attribute.unit,
              value:
                av.valueText ??
                (av.valueNumber !== null && av.valueNumber !== undefined
                  ? String(av.valueNumber)
                  : av.valueBoolean !== null && av.valueBoolean !== undefined
                    ? av.valueBoolean
                      ? "Yes"
                      : "No"
                    : Array.isArray(av.valueJson)
                      ? av.valueJson.join(", ")
                      : ""),
            })).filter((s: any) => s.value !== "")}
            compliance={rawProduct.compliance}
            shipping={rawProduct.shippingProfile}
            faqs={rawProduct.faqs || []}
          />
          <ProductReviewsSection
            productId={product.id}
            productName={product.name}
            reviews={reviewSummary.reviews}
            averageRating={reviewSummary.averageRating}
            reviewCount={reviewSummary.count}
          />
          <RecentlyViewedProducts
            currentProduct={{
              id: product.id,
              name: product.name,
              price: product.price,
              image: product.primaryImage,
            }}
          />
        </div>
      </div>
    </>
  );
}
