import Link from "next/link";
import { getStorefrontProducts, getStorefrontCategories } from "@/services/storefront.service";
import { ProductCard } from "@/components/storefront/product-card";
import { CatalogSidebarFilters } from "@/components/storefront/catalog-sidebar-filters";
import { ShopSortSelect } from "@/components/storefront/shop-sort-select";
import { ChevronRight, SlidersHorizontal, ArrowLeft, ArrowRight, Phone } from "lucide-react";
import { WhatsAppIcon } from "@/components/shared/icons";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Shop All Toys | Toyque",
  description:
    "Explore our collection of non-toxic wooden toys, sensory puzzles, and playful kids' gifts.",
};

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

  const buildPageUrl = (targetPage: number) => {
    const q = new URLSearchParams();
    if (params.category) q.set("category", params.category);
    if (params.age) q.set("age", params.age);
    if (searchQuery) q.set("search", searchQuery);
    if (params.sort) q.set("sort", params.sort);
    if (params.inStock) q.set("inStock", params.inStock);
    if (params.minPrice) q.set("minPrice", params.minPrice);
    if (params.maxPrice) q.set("maxPrice", params.maxPrice);
    q.set("page", String(targetPage));
    return `/shop?${q.toString()}`;
  };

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

  return (
    <div className="bg-white min-h-screen py-6 sm:py-8">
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
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
                {formattedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="mt-10 pt-6 border-t border-[#e2e5f0] flex items-center justify-center gap-3">
                {page > 1 ? (
                  <Link
                    href={buildPageUrl(page - 1)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#e2e5f0] bg-white rounded-[10px] text-xs font-bold text-[#1e2251] hover:border-[#1e2251] transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Previous</span>
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#e2e5f0] bg-[#f8f9fc] rounded-[10px] text-xs font-bold text-[#4a4f78]/50 cursor-not-allowed">
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Previous</span>
                  </span>
                )}

                <span className="text-xs font-bold text-[#4a4f78] px-2">
                  Page {pagination.page} of {pagination.totalPages}
                </span>

                {page < pagination.totalPages ? (
                  <Link
                    href={buildPageUrl(page + 1)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#e2e5f0] bg-white rounded-[10px] text-xs font-bold text-[#1e2251] hover:border-[#1e2251] transition-colors"
                  >
                    <span>Next</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#e2e5f0] bg-[#f8f9fc] rounded-[10px] text-xs font-bold text-[#4a4f78]/50 cursor-not-allowed">
                    <span>Next</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                )}
              </div>
            )}

            {/* Bottom Support Banner */}
            <div className="mt-12 rounded-[14px] bg-[#edf3ff] border border-[#e2e5f0] p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-[#1e2251] fk-font-heading">
                  Need help choosing a toy?
                </h2>
                <p className="text-xs sm:text-sm text-[#4a4f78] mt-1">
                  Tell us your child&apos;s age and interests — we&apos;ll recommend the best picks.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <a
                  href="https://wa.me/918220431210?text=Hi%20Toyque!%20Need%20help%20choosing%20a%20toy."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#25D366] hover:bg-[#1fa86a] text-white text-xs font-extrabold transition-colors"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  <span>Ask on WhatsApp</span>
                </a>
                <a
                  href="tel:+918220431210"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1e2251] hover:bg-[#2a306e] text-white text-xs font-extrabold transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call Us</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
