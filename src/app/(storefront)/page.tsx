import {
  getBestSellers,
  getNewArrivals,
  getStorefrontProducts,
} from "@/services/storefront.service";
import { HeroBanner } from "@/components/storefront/hero-banner";
import { AgeCarousel } from "@/components/storefront/age-carousel";
import { ProductCarouselSection } from "@/components/storefront/product-carousel-section";
import { CategoryCarousel } from "@/components/storefront/category-carousel";
import { BrandStory } from "@/components/storefront/brand-story";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  buildFaqSchema,
  buildOrganizationSchema,
  buildPageMetadata,
  buildWebSiteSchema,
  SITE_CONFIG,
  STOREFRONT_HOME_FAQS,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata = buildPageMetadata({
  title: SITE_CONFIG.defaultTitle,
  description: SITE_CONFIG.defaultDescription,
  path: "/",
});

function mapProductForCard(p: any) {
  const minVariant = p.variants?.[0];
  const totalStock =
    p.variants?.reduce(
      (sum: number, v: any) => sum + (v.availableQuantity || 0),
      0
    ) || 0;
  return {
    id: p.id,
    sku: minVariant?.sku || p.slug,
    name: p.name,
    price: minVariant ? Number(minVariant.sellingPrice) : 0,
    salePrice: minVariant?.mrp ? Number(minVariant.mrp) : null,
    availableQuantity: totalStock,
    category: p.category
      ? { name: p.category.name, slug: p.category.slug }
      : null,
    targetAgeGroup: p.targetAgeGroup || null,
    primaryImage: p.images?.[0]?.imageUrl || "/products/catalog/placeholder.webp",
    secondaryImage: p.images?.[1]?.imageUrl || p.images?.[0]?.imageUrl || null,
    variants: (p.variants || []).map((v: any) => ({
      id: v.id,
      name: v.variantName,
      stock: v.availableQuantity,
      size: v.sizeOrStyle,
    })),
  };
}

export default async function StorefrontHomePage() {
  const [bestsellersRaw, newArrivalsRaw, giftsUnder999Res] = await Promise.all([
    getBestSellers(8),
    getNewArrivals(8),
    getStorefrontProducts({
      maxPrice: 999,
      inStockOnly: true,
      pageSize: 8,
      sortBy: "popular",
    }),
  ]);

  const bestsellers = bestsellersRaw.map(mapProductForCard);
  const newArrivals = newArrivalsRaw.map(mapProductForCard);
  const giftsUnder999 = giftsUnder999Res.products.map(mapProductForCard);

  return (
    <>
      <JsonLd data={buildOrganizationSchema()} />
      <JsonLd data={buildWebSiteSchema()} />
      <JsonLd data={buildFaqSchema(STOREFRONT_HOME_FAQS)} />

      {/* 1. HERO BANNER */}
      <HeroBanner />

      {/* 2. SHOP BY AGE CAROUSEL */}
      <AgeCarousel />

      {/* 4. BESTSELLERS CAROUSEL */}
      <ProductCarouselSection
        id="bestsellers"
        title="Bestsellers"
        subtitle="The toys parents order most, all in stock."
        products={bestsellers}
        viewMoreHref="/shop?sort=popular"
        viewMoreLabel="View more"
      />

      {/* 5. SHOP BY CATEGORY CAROUSEL */}
      <CategoryCarousel />

      {/* 6. NEW ARRIVALS CAROUSEL */}
      <ProductCarouselSection
        id="new-arrivals"
        title="New Arrivals"
        subtitle="Just landed at Toyque."
        products={newArrivals}
        viewMoreHref="/shop?sort=newest"
        viewMoreLabel="View more"
      />

      {/* 7. GIFTS UNDER ₹999 CAROUSEL */}
      <ProductCarouselSection
        id="gifts-under-999"
        title="Gifts under ₹999"
        subtitle="Birthday gifts and return gifts that are easy on the budget."
        products={giftsUnder999}
        viewMoreHref="/shop?maxPrice=999"
        viewMoreLabel="View more"
      />

      {/* 8. BRAND STORY SPLIT SECTION */}
      <BrandStory />
    </>
  );
}
