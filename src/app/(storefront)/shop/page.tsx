import Link from "next/link";
import { getStorefrontProducts, getStorefrontCategories } from "@/services/storefront.service";
import { ProductCard } from "@/components/storefront/product-card";
import { CatalogFilterBar } from "@/components/storefront/catalog-filter-bar";
import { ChevronRight, SlidersHorizontal, ArrowLeft, ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Shop All Collections | Ruha Aura",
  description:
    "Explore our collection of non-toxic wooden toys, gentle hair accessories, and waterproof 18K anti-tarnish jewellery.",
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

  const [{ products, pagination }, categories] = await Promise.all([
    getStorefrontProducts({
      categorySlug: params.category,
      targetAgeGroup: params.age && params.age !== "All Ages" ? params.age : undefined,
      search: searchQuery,
      minPrice,
      maxPrice,
      sortBy: params.sort || "newest",
      inStockOnly,
      page,
      pageSize: 24,
    }),
    getStorefrontCategories(),
  ]);

  const VIRTUAL_CATEGORIES: Record<string, { name: string; description: string }> = {
    jewellery: {
      name: "Jewellery Collection",
      description: "Waterproof 18K anti-tarnish earrings, bracelets, rings, and dainty necklaces crafted for everyday shine.",
    },
    "hair-accessories": {
      name: "Hair Accessories",
      description: "Gentle floral claw clips, satin scrunchies, and silk-ribbon bows designed for snag-free hold.",
    },
  };

  const activeCategory =
    categories.find((c) => c.slug === params.category) ||
    (params.category && VIRTUAL_CATEGORIES[params.category]
      ? { slug: params.category, ...VIRTUAL_CATEGORIES[params.category] }
      : undefined);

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

  // Helper to build preserved pagination URLs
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

  return (
    <div className="bg-[#FAF8F4] min-h-screen py-4 sm:py-5 border-b border-[#EAE4DC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Compact Header Row: Breadcrumb + Title + Count */}
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 mb-3 border-b border-[#EAE4DC]/70">
          <div>
            <nav className="flex items-center gap-1.5 text-[11px] text-slate-500 mb-1">
              <Link href="/" className="hover:text-[#202321] transition-colors">
                Home
              </Link>
              <ChevronRight className="w-3 h-3 text-slate-400" />
              <Link href="/shop" className="hover:text-[#202321] transition-colors">
                Shop
              </Link>
              {activeCategory && (
                <>
                  <ChevronRight className="w-3 h-3 text-slate-400" />
                  <span className="text-[#202321] font-semibold">{activeCategory.name}</span>
                </>
              )}
            </nav>
            <div className="flex items-baseline gap-2.5">
              <h1 className="font-heading text-xl sm:text-2xl font-semibold text-[#202321] tracking-tight">
                {searchQuery
                  ? `Search: "${searchQuery}"`
                  : activeCategory
                  ? activeCategory.name
                  : "All Collections"}
              </h1>
              <span className="text-xs text-slate-500 font-medium">
                ({pagination.total} items)
              </span>
            </div>
          </div>

          <span className="hidden sm:inline-block text-[11px] text-slate-500 font-medium">
            Showing <strong className="text-[#202321]">{formattedProducts.length}</strong> of {pagination.total}
          </span>
        </div>

        {/* Compact Filter Bar */}
        <CatalogFilterBar
          key={searchQuery || ""}
          categories={categories}
          totalResults={pagination.total}
          currentCount={formattedProducts.length}
        />

        {/* Product Grid: 4 columns on wide screens, 2 on mobile */}
        {formattedProducts.length === 0 ? (
          <div className="py-20 text-center text-slate-500 space-y-4 bg-white rounded-3xl border border-[#EAE4DC] p-8">
            <div className="w-14 h-14 rounded-full bg-[#FAF8F4] border border-[#EAE4DC] flex items-center justify-center mx-auto text-slate-400">
              <SlidersHorizontal className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-heading text-lg font-bold text-[#202321]">
                No matching creations found
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Try adjusting your search or clearing active filters to see all available products.
              </p>
            </div>
            <Link
              href="/shop"
              className="inline-block bg-[#202321] text-white px-5 py-2 text-xs font-bold tracking-wider uppercase hover:bg-black transition-colors rounded-xl shadow-xs"
            >
              Reset All Filters
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {formattedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="mt-12 pt-6 border-t border-[#EAE4DC] flex items-center justify-center gap-3">
            {page > 1 ? (
              <Link
                href={buildPageUrl(page - 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#EAE4DC] bg-white rounded-xl text-xs font-semibold text-[#202321] hover:border-[#B38B45] transition-colors shadow-2xs"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-200 bg-slate-50 rounded-xl text-xs font-semibold text-slate-400 cursor-not-allowed">
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </span>
            )}

            <span className="text-xs font-medium text-slate-600 px-2 font-mono">
              Page {pagination.page} of {pagination.totalPages}
            </span>

            {page < pagination.totalPages ? (
              <Link
                href={buildPageUrl(page + 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#EAE4DC] bg-white rounded-xl text-xs font-semibold text-[#202321] hover:border-[#B38B45] transition-colors shadow-2xs"
              >
                <span>Next</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-200 bg-slate-50 rounded-xl text-xs font-semibold text-slate-400 cursor-not-allowed">
                <span>Next</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
