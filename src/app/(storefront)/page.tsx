import {
  getStorefrontConfig,
  getStorefrontCategories,
  getNewArrivals,
  getBestSellers,
} from "@/services/storefront.service";
import { HeroBanner } from "@/components/storefront/hero-banner";
import { CollectionGrid } from "@/components/storefront/collection-grid";
import { SignatureCollection } from "@/components/storefront/signature-collection";
import { ProductGridSection } from "@/components/storefront/product-grid-section";
import { BrandStory } from "@/components/storefront/brand-story";
import { CustomDesignSection } from "@/components/storefront/custom-design-section";
import { InstagramGallery } from "@/components/storefront/instagram-gallery";
import { NewsletterSection } from "@/components/storefront/newsletter-section";

export const dynamic = "force-dynamic";

export default async function StorefrontHomePage() {
  const [config, categories, newArrivals, bestSellers] = await Promise.all([
    getStorefrontConfig(),
    getStorefrontCategories(),
    getNewArrivals(8),
    getBestSellers(8),
  ]);

  // Combine products for display, prioritizing actual catalogue items
  const featuredProducts = newArrivals.length > 0 ? newArrivals : bestSellers;

  return (
    <>
      {/* SECTION 3: HERO BANNER */}
      <HeroBanner
        heading={config.hero.heading}
        subheading={config.hero.subheading}
        ctaText={config.hero.ctaText}
        ctaLink={config.hero.ctaLink}
        desktopImage={config.hero.desktopImage}
        mobileImage={config.hero.mobileImage}
      />

      {/* SECTION 4: SHOP BY COLLECTION */}
      <CollectionGrid categories={categories} />

      {/* SECTION 5: SIGNATURE COLLECTION */}
      <SignatureCollection
        title={config.signature.title}
        subtitle={config.signature.subtitle}
        description={config.signature.description}
        ctaText={config.signature.ctaText}
        ctaLink={config.signature.ctaLink}
        image={config.signature.image}
      />

      {/* SECTION 6: NEW ARRIVALS / BEST SELLERS */}
      <ProductGridSection
        title="New Arrivals"
        subtitle="Explore our latest bridal blouses, handwoven silks, and curated festive silhouettes."
        products={featuredProducts}
        viewAllLink="/shop?sort=newest"
      />

      {/* SECTION 7: BRAND STORY */}
      <BrandStory
        heading={config.story.heading}
        text1={config.story.text1}
        text2={config.story.text2}
        ctaText={config.story.ctaText}
        ctaLink={config.story.ctaLink}
        image={config.story.image}
      />

      {/* SECTION 8: CUSTOM DESIGN / DESIGNER ENQUIRY */}
      <CustomDesignSection
        enabled={config.customDesign.enabled}
        heading={config.customDesign.heading}
        description={config.customDesign.description}
        whatsappNumber={config.customDesign.whatsappNumber}
        whatsappMessage={config.customDesign.whatsappMessage}
      />

      {/* SECTION 9: INSTAGRAM GALLERY */}
      <InstagramGallery
        handle={config.instagram.handle}
        url={config.instagram.url}
        images={config.instagram.images}
      />

      {/* SECTION 10: NEWSLETTER */}
      <NewsletterSection
        heading={config.newsletter.heading}
        subheading={config.newsletter.subheading}
      />
    </>
  );
}

