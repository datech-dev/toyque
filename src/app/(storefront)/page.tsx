import { getHomepageShowcase } from "@/services/storefront.service";
import { HeroBanner } from "@/components/storefront/hero-banner";
import { CategoryBubbles } from "@/components/storefront/category-bubbles";
import { FeaturedFavourites } from "@/components/storefront/featured-favourites";
import { CollectionsShowcase } from "@/components/storefront/collections-showcase";
import { BrandStory } from "@/components/storefront/brand-story";

export const dynamic = "force-dynamic";

export default async function StorefrontHomePage() {
  const showcase = await getHomepageShowcase();

  return (
    <>
      {/* 1. HERO SPLIT SECTION ("Small treasures. Everyday elegance.") */}
      <HeroBanner />

      {/* 2. CATEGORY BUBBLES ("A little something for everyone.") */}
      <CategoryBubbles />

      {/* 3. FEATURED FAVOURITES ("Meet your new little favourites.") */}
      <FeaturedFavourites showcase={showcase} />

      {/* 4. SIGNATURE WORLDS (3-Card Curated Collections: Hair Edit, Jewellery, Kids' Play) */}
      <CollectionsShowcase />

      {/* 5. PHILOSOPHY STORY, TRUST PILLARS & NEWSLETTER */}
      <BrandStory />
    </>
  );
}
