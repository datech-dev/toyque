import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getStorefrontProductById, getStorefrontProducts } from "@/services/storefront.service";
import { getApprovedProductReviews } from "@/services/review.service";
import { ProductDetailView } from "@/components/storefront/product-detail-view";
import { ProductReviewsSection } from "@/components/storefront/product-reviews-section";
import { RecentlyViewedProducts } from "@/components/storefront/recently-viewed-products";
import { ProductPimDetails } from "@/components/storefront/product-pim-details";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  getAbsoluteUrl,
  SITE_CONFIG,
} from "@/lib/seo";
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
    const priceText = minVariant ? `₹${Number(minVariant.sellingPrice).toFixed(0)}` : "";
    const ageText = product.targetAgeGroup ? ` for ${product.targetAgeGroup}` : "";
    const categoryText = product.category?.name || "Kids' Toys";

    const canonicalPath = `/product/${product.slug || product.id}`;
    const canonicalUrl = getAbsoluteUrl(canonicalPath);
    const rawDesc =
      product.shortDescription ||
      product.description ||
      `Buy ${product.name}${ageText} online in India at Toyque. Safe, non-toxic ${categoryText.toLowerCase()} with pan-India delivery.`;
    const description = rawDesc.length > 158 ? `${rawDesc.slice(0, 155).trim()}...` : rawDesc;
    const title = `${product.name}${ageText ? ` (${product.targetAgeGroup})` : ""}`;
    const ogImageUrl = primaryImg
      ? primaryImg.startsWith("http")
        ? primaryImg
        : getAbsoluteUrl(primaryImg)
      : getAbsoluteUrl(SITE_CONFIG.defaultOgImage);

    return {
      title,
      description,
      keywords: [
        product.name,
        categoryText,
        ...(product.targetAgeGroup ? [`toys for ${product.targetAgeGroup}`] : []),
        ...(product.material ? [`${product.material} toy`] : []),
        "buy toys online India",
        "safe non-toxic kids toys",
        "Toyque",
      ],
      alternates: {
        canonical: canonicalUrl,
      },
      openGraph: {
        title: `${title}${priceText ? ` — ${priceText}` : ""} | Toyque`,
        description,
        url: canonicalUrl,
        siteName: SITE_CONFIG.name,
        locale: SITE_CONFIG.locale,
        type: "website",
        images: [{ url: ogImageUrl, alt: product.name }],
      },
      twitter: {
        card: "summary_large_image",
        title: `${title} | Toyque`,
        description,
        images: [ogImageUrl],
      },
    };
  } catch {
    return {
      title: "Product Not Found",
      robots: { index: false, follow: true },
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

  const [relatedResult, reviewSummary, whatsappRow, phoneRow, codRow] = await Promise.all([
    getStorefrontProducts({
      categorySlug: rawProduct.category.slug,
      inStockOnly: true,
      pageSize: 5,
    }),
    getApprovedProductReviews(rawProduct.id),
    prisma.businessSetting.findUnique({ where: { key: "contact_whatsapp" } }),
    prisma.businessSetting.findUnique({ where: { key: "phone" } }),
    prisma.businessSetting.findUnique({ where: { key: "cod_enabled" } }),
  ]);

  const rawWhatsapp = whatsappRow?.value && whatsappRow.value !== "+910000000000"
    ? whatsappRow.value
    : phoneRow?.value || "917338877619";
  const cleanWhatsapp = rawWhatsapp.replace(/\D/g, "");
  const businessWhatsappNumber = cleanWhatsapp.length === 10 ? `91${cleanWhatsapp}` : cleanWhatsapp || "917338877619";

  const shippingRules = {
    freeThreshold: 999,
    standardCharge: 70,
    codEnabled: false,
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
    gstRate: rawProduct.gstRate != null ? Number(rawProduct.gstRate) : null,
    gstIncluded: Boolean(rawProduct.gstIncluded),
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

  const productUrl = getAbsoluteUrl(`/product/${rawProduct.slug || rawProduct.id}`);
  const absoluteImages = product.images.length > 0
    ? product.images.map((img: { url: string }) =>
        img.url.startsWith("http") ? img.url : getAbsoluteUrl(img.url)
      )
    : [getAbsoluteUrl(product.primaryImage)];

  // Structured Data (JSON-LD) for Rich Results on Google India
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: absoluteImages,
    description: product.description || rawProduct.shortDescription || product.name,
    sku: product.sku,
    brand: {
      "@type": "Brand",
      name: SITE_CONFIG.name,
    },
    ...(product.category ? { category: product.category.name } : {}),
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
      url: productUrl,
      price: product.price,
      priceCurrency: "INR",
      itemCondition: "https://schema.org/NewCondition",
      availability:
        product.availableQuantity > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      seller: {
        "@type": "Organization",
        name: SITE_CONFIG.name,
      },
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingRate: {
          "@type": "MonetaryAmount",
          value: product.price >= shippingRules.freeThreshold ? 0 : shippingRules.standardCharge,
          currency: "INR",
        },
        shippingDestination: {
          "@type": "DefinedRegion",
          addressCountry: "IN",
        },
      },
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "IN",
        returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: 7,
      },
    },
  };

  const breadcrumbJsonLd = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Shop", url: "/shop" },
    ...(product.category
      ? [
          {
            name: product.category.name,
            url: `/shop?category=${encodeURIComponent(product.category.slug)}`,
          },
        ]
      : []),
    { name: product.name, url: productUrl },
  ]);

  const faqItems = Array.isArray(rawProduct.faqs)
    ? rawProduct.faqs
        .filter((f: any) => f && f.question && f.answer)
        .map((f: any) => ({ question: String(f.question), answer: String(f.answer) }))
    : [];

  return (
    <>
      <JsonLd data={productJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      {faqItems.length > 0 && <JsonLd data={buildFaqSchema(faqItems)} />}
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
