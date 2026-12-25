import Link from "next/link";
import type { Metadata } from "next";
import { getStorefrontProducts, getStorefrontCategories } from "@/services/storefront.service";
import { CatalogSidebarFilters } from "@/components/storefront/catalog-sidebar-filters";
import { ShopSortSelect } from "@/components/storefront/shop-sort-select";
import { ShopProductGrid } from "@/components/storefront/shop-product-grid";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildBreadcrumbSchema, buildPageMetadata } from "@/lib/seo";
import { ChevronRight, SlidersHorizontal } from "lucide-react";

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: ShopPageProps): Promise<Metadata> {
  const params = await searchParams;
  const searchQuery = (params.search || params.q || "").trim();

  if (searchQuery) {
    return buildPageMetadata({
      title: `Search results for "${searchQuery}"`,
      description: `Browse Toyque results for ${searchQuery} — safe, non-toxic kids' toys, puzzles, and accessories with pan-India delivery.`,
      path: "/shop",
      noIndex: true,
    });
  }

  if (params.category) {
    const label = params.category
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
    return buildPageMetadata({
      title: `${label} Online India`,
      description: `Shop ${label.toLowerCase()} at Toyque. Child-safe, non-toxic materials curated for curious young minds with pan-India shipping.`,
      path: `/shop?category=${encodeURIComponent(params.category)}`,
    });
  }

  if (params.age && params.age !== "All Ages") {
    return buildPageMetadata({
      title: `Best Toys for ${params.age} Online India`,
      description: `Age-appropriate, safe wooden toys, sensory puzzles & educational gifts for ${params.age} at Toyque India.`,
      path: `/shop?age=${encodeURIComponent(params.age)}`,
    });
  }

  if (params.maxPrice === "999") {
    return buildPageMetadata({
      title: "Kids' Gifts Under ₹999 India",
      description: "Thoughtful birthday gifts and party return gifts under ₹999 for kids. Safe, engaging, and delivered pan-India.",
      path: "/shop?maxPrice=999",
    });
  }

  return buildPageMetadata({
    title: "Shop All Toys, Puzzles & Kids' Accessories India",
    description:
      "Explore non-toxic wooden toys, STEM & sensory puzzles, kids' hair accessories, jewellery, and gift sets online in India.",
    path: "/shop",
  });
}

interface ShopPageProps {
  searchParams: Promise<{
    category?: string;
    age?: string;
    search?: string;
    q?: string;
    sort?: "newest" | "price_asc" | "price_desc" | "popular";
    inStock?: string;
    minPrice?: string;
    maxPrice?: string;
    page?: string;
  }>;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const params = await searchParams;
  const page = Number(params.page) || 1;
  const searchQuery = (params.search || params.q || "").trim() || undefined;
  const inStockOnly = params.inStock === "true";
  const minPrice = params.minPrice ? Number(params.minPrice) : undefined;
  const maxPrice = params.maxPrice ? Number(params.maxPrice) : undefined;
  const currentSort = params.sort || "newest";

  const [{ products, pagination }, categories] = await Promise.all([
    getStorefrontProducts({
      categorySlug: params.category,
      targetAgeGroup: params.age && params.age !== "All Ages" ? params.age : undefined,
      search: searchQuery,
      minPrice,
      maxPrice,
      sortBy: currentSort,
      inStockOnly,
      page,
      pageSize: 24,
    }),
    getStorefrontCategories(),
  ]);

  const activeCategory = categories.find((c) => c.slug === params.category);

  const formattedProducts = products.map((p: any) => {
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
      targetAgeGroup: p.targetAgeGroup || null,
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

  const pageTitle = searchQuery
    ? `Search: "${searchQuery}"`
    : activeCategory
      ? activeCategory.name
      : params.age
        ? `Toys for ${params.age}`
        : params.maxPrice === "999"
          ? "Gifts under ₹999"
          : currentSort === "popular"
            ? "Bestselling Toys"
            : "All Toys";

  const filterKey = JSON.stringify({
    category: params.category,
    age: params.age,
    search: searchQuery,
    sort: currentSort,
    inStock: params.inStock,
    minPrice: params.minPrice,
    maxPrice: params.maxPrice,
  });

  const breadcrumbItems = [
    { name: "Home", url: "/" },
    { name: "Shop", url: "/shop" },
    ...(activeCategory
      ? [{ name: activeCategory.name, url: `/shop?category=${encodeURIComponent(activeCategory.slug)}` }]
      : []),
  ];

  return (
    <div className="bg-white min-h-screen py-6 sm:py-8">
      <JsonLd data={buildBreadcrumbSchema(breadcrumbItems)} />
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumbs & Title */}
        <div className="mb-6 pb-5 border-b border-[#e2e5f0]">
          <nav className="flex items-center gap-1.5 text-xs text-[#4a4f78] mb-2">
            <Link href="/" className="hover:text-[#1e2251] font-semibold">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#1e2251] font-bold">{pageTitle}</span>
          </nav>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1e2251] fk-font-heading">
            {pageTitle}
          </h1>
          <p className="text-sm text-[#4a4f78] mt-1">
            Safe, non-toxic wooden toys, sensory puzzles, and playful gifts for curious minds.
          </p>
        </div>

        {/* Main 2-Column Layout: Left Sidebar + Right Product Grid */}
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
          <CatalogSidebarFilters categories={categories} />

          <div className="flex-1 w-full">
            {/* Top Utility Bar: Count + Sort */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <p className="text-sm font-bold text-[#4a4f78]">
                {pagination.total} {pagination.total === 1 ? "product" : "products"}
              </p>
              <ShopSortSelect currentSort={currentSort} />
            </div>

            {formattedProducts.length === 0 ? (
              <div className="py-16 text-center space-y-4 bg-[#f8f9fc] rounded-[14px] border border-[#e2e5f0] p-8">
                <div className="w-12 h-12 rounded-full bg-white border border-[#e2e5f0] flex items-center justify-center mx-auto text-[#4a4f78]">
                  <SlidersHorizontal className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-[#1e2251] fk-font-heading">
                    No matching toys found
                  </h3>
                  <p className="text-xs sm:text-sm text-[#4a4f78] mt-1 max-w-sm mx-auto">
                    Try adjusting your price range, age group, or clearing active filters.
                  </p>
                </div>
                <Link
                  href="/shop"
                  className="inline-block bg-[#ffc93c] hover:bg-[#f5b400] text-[#1e2251] px-6 py-2.5 text-xs font-extrabold rounded-full transition-colors"
                >
                  Reset All Filters
                </Link>
              </div>
            ) : (
              <ShopProductGrid
                key={filterKey}
                initialProducts={formattedProducts}
                initialPage={page}
                totalPages={pagination.totalPages}
                totalCount={pagination.total}
                filterQuery={{
                  category: params.category,
                  age: params.age,
                  search: searchQuery,
                  sort: currentSort,
                  inStock: params.inStock,
                  minPrice: params.minPrice,
                  maxPrice: params.maxPrice,
                }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
