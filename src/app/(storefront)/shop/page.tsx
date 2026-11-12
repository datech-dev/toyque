import Link from "next/link";
import { getStorefrontProducts, getStorefrontCategories } from "@/services/storefront.service";
import { ProductCard } from "@/components/storefront/product-card";
import { SlidersHorizontal, ChevronRight } from "lucide-react";

export const dynamic = "force-dynamic";

interface ShopPageProps {
  searchParams: Promise<{
    category?: string;
    collection?: string;
    search?: string;
    sort?: "newest" | "price_asc" | "price_desc" | "popular";
    fabric?: string;
    inStock?: string;
    page?: string;
  }>;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const params = await searchParams;
  const page = Number(params.page) || 1;
  const inStockOnly = params.inStock === "true";

  const [{ products, pagination }, categories] = await Promise.all([
    getStorefrontProducts({
      category: params.category,
      collection: params.collection,
      search: params.search,
      sortBy: params.sort || "newest",
      fabric: params.fabric,
      inStockOnly,
      page,
      pageSize: 16,
    }),
    getStorefrontCategories(),
  ]);

  const activeCategory = categories.find((c) => c.slug === params.category);

  return (
    <div className="bg-[#F5F0E8] min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb Navigation */}
        <nav className="flex items-center gap-2 text-xs text-[#806C59] mb-6">
          <Link href="/" className="hover:text-[#713D45] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3 h-3 text-[#927B6B]" />
          <Link href="/shop" className="hover:text-[#713D45] transition-colors">
            Shop
          </Link>
          {activeCategory && (
            <>
              <ChevronRight className="w-3 h-3 text-[#927B6B]" />
              <span className="text-[#352A24] font-medium">{activeCategory.name}</span>
            </>
          )}
          {params.collection && (
            <>
              <ChevronRight className="w-3 h-3 text-[#927B6B]" />
              <span className="text-[#352A24] font-medium">{params.collection}</span>
            </>
          )}
        </nav>

        {/* Collection Header Banner */}
        <div className="mb-10 text-center max-w-2xl mx-auto">
          <span className="text-xs uppercase tracking-[0.3em] text-[#806C59] font-medium font-sans block mb-2">
            AAZHI Catalog
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-normal text-[#352A24] tracking-tight">
            {activeCategory ? activeCategory.name : params.collection ? params.collection : "All Creations"}
          </h1>
          <p className="text-xs sm:text-sm text-[#806C59] font-light mt-2">
            {activeCategory?.description ||
              "Discover pure handloom silks, custom-tailored bridal blouses, and bespoke couture crafted by our master artisans."}
          </p>
        </div>

        {/* Filter Bar & Category Pills */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 mb-8 border-b border-[#927B6B]/20">
          {/* Category Quick Pills */}
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-2 lg:pb-0">
            <Link
              href="/shop"
              className={`px-4 py-1.5 rounded-full text-xs font-medium tracking-wide whitespace-nowrap transition-colors ${
                !params.category
                  ? "bg-[#352A24] text-white"
                  : "bg-[#E9DFD1] text-[#352A24] hover:bg-[#927B6B]/20"
              }`}
            >
              All Pieces ({pagination.totalCount})
            </Link>
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/shop?category=${c.slug}${params.sort ? `&sort=${params.sort}` : ""}`}
                className={`px-4 py-1.5 rounded-full text-xs font-medium tracking-wide whitespace-nowrap transition-colors ${
                  params.category === c.slug
                    ? "bg-[#713D45] text-white"
                    : "bg-[#E9DFD1] text-[#352A24] hover:bg-[#927B6B]/20"
                }`}
              >
                {c.name} ({c.productCount})
              </Link>
            ))}
          </div>

          {/* Sort & Count */}
          <div className="flex items-center justify-between lg:justify-end gap-4 text-xs">
            <span className="text-[#806C59]">
              Showing <strong className="text-[#352A24]">{products.length}</strong> of {pagination.totalCount} items
            </span>

            <form method="GET" action="/shop" className="flex items-center gap-2">
              {params.category && <input type="hidden" name="category" value={params.category} />}
              {params.collection && <input type="hidden" name="collection" value={params.collection} />}
              <label htmlFor="sort" className="text-[#806C59] font-medium hidden sm:inline">
                Sort By:
              </label>
              <select
                id="sort"
                name="sort"
                defaultValue={params.sort || "newest"}
                className="bg-[#E9DFD1] border border-[#927B6B]/30 rounded px-3 py-1.5 text-xs text-[#352A24] outline-none cursor-pointer focus:border-[#713D45]"
              >
                <option value="newest">Newest First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="popular">Popularity</option>
              </select>
              <button
                type="submit"
                className="px-3 py-1.5 bg-[#352A24] text-white rounded text-xs font-medium hover:bg-[#713D45] transition-colors"
              >
                Apply
              </button>
            </form>
          </div>
        </div>

        {/* Product Grid */}
        {products.length === 0 ? (
          <div className="py-24 text-center text-[#806C59] space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#E9DFD1] flex items-center justify-center mx-auto text-[#806C59]">
              <SlidersHorizontal className="w-8 h-8 opacity-60" />
            </div>
            <div>
              <h3 className="font-heading text-xl font-medium text-[#352A24]">
                No garments found
              </h3>
              <p className="text-xs mt-1">
                Try resetting your filters or exploring our other collections.
              </p>
            </div>
            <Link
              href="/shop"
              className="inline-block bg-[#352A24] text-white px-6 py-2.5 text-xs font-semibold tracking-wider uppercase hover:bg-[#713D45] transition-colors rounded"
            >
              Reset Filters
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="mt-16 flex items-center justify-center gap-2">
            {page > 1 && (
              <Link
                href={`/shop?page=${page - 1}${params.category ? `&category=${params.category}` : ""}${params.sort ? `&sort=${params.sort}` : ""}`}
                className="px-4 py-2 border border-[#927B6B]/30 rounded text-xs text-[#352A24] hover:bg-[#E9DFD1] transition-colors"
              >
                Previous
              </Link>
            )}
            <span className="text-xs text-[#806C59] px-3">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            {page < pagination.totalPages && (
              <Link
                href={`/shop?page=${page + 1}${params.category ? `&category=${params.category}` : ""}${params.sort ? `&sort=${params.sort}` : ""}`}
                className="px-4 py-2 border border-[#927B6B]/30 rounded text-xs text-[#352A24] hover:bg-[#E9DFD1] transition-colors"
              >
                Next
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

