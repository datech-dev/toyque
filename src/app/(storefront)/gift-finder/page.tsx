import Link from "next/link";
import { getStorefrontProducts } from "@/services/storefront.service";
import { ProductCard } from "@/components/storefront/product-card";
import { Sparkles, Gift, ArrowRight } from "lucide-react";
import { buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata = buildPageMetadata({
  title: "Kids' Gift Finder by Age & Budget India",
  description:
    "Find the perfect birthday or festive gift for kids by age group (0-2, 3-5, 6-8, 9+ years), budget, and STEM play focus with pan-India delivery.",
  path: "/gift-finder",
});

interface GiftFinderPageProps {
  searchParams: Promise<{
    age?: string;
    budget?: string;
    stem?: string;
  }>;
}

const BUDGET_OPTIONS = [
  { key: "under-299", label: "Under ₹299", maxPrice: 299 },
  { key: "300-599", label: "₹300 – ₹599", minPrice: 300, maxPrice: 599 },
  { key: "600-plus", label: "₹600+", minPrice: 600 },
];

const AGE_OPTIONS = ["0-2 Years", "3-5 Years", "6-8 Years", "9+ Years"];

export default async function GiftFinderPage({ searchParams }: GiftFinderPageProps) {
  const params = await searchParams;
  const selectedAge = params.age || undefined;
  const selectedBudget = BUDGET_OPTIONS.find((b) => b.key === params.budget);
  const stemOnly = params.stem === "true";

  const { products } = await getStorefrontProducts({
    targetAgeGroup: selectedAge,
    minPrice: selectedBudget?.minPrice,
    maxPrice: selectedBudget?.maxPrice,
    isStem: stemOnly || undefined,
    inStockOnly: true,
    pageSize: 12,
    sortBy: "popular",
  });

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
    };
  });

  const buildUrl = (updates: Record<string, string | undefined>) => {
    const q = new URLSearchParams();
    const age = "age" in updates ? updates.age : params.age;
    const budget = "budget" in updates ? updates.budget : params.budget;
    const stem = "stem" in updates ? updates.stem : params.stem;
    if (age) q.set("age", age);
    if (budget) q.set("budget", budget);
    if (stem) q.set("stem", stem);
    const qs = q.toString();
    return qs ? `/gift-finder?${qs}` : "/gift-finder";
  };

  return (
    <div className="bg-[#FAF8F4] min-h-screen py-10 border-b border-[#EAE4DC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.25em] text-[#9A6B00] mb-2">
            <Gift className="w-3.5 h-3.5" /> Interactive Gift Curation
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-semibold text-[#202321]">
            Toyque Gift Finder
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-2">
            Pick an age group and budget to discover thoughtful, child-safe gifts ready to wrap.
          </p>
        </div>

        {/* Interactive Selector Pills */}
        <div className="bg-white p-6 rounded-2xl border border-[#EAE4DC] shadow-2xs mb-8 space-y-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#202321] mb-2.5">
              1. Child&apos;s Age Group
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                href={buildUrl({ age: undefined })}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  !selectedAge
                    ? "bg-[#202321] text-white border-[#202321]"
                    : "bg-[#FAF8F5] text-[#202321] border-[#EAE4DC] hover:border-[#B38B45]"
                }`}
              >
                All Ages
              </Link>
              {AGE_OPTIONS.map((age) => (
                <Link
                  key={age}
                  href={buildUrl({ age: selectedAge === age ? undefined : age })}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    selectedAge === age
                      ? "bg-[#202321] text-white border-[#202321]"
                      : "bg-[#FAF8F5] text-[#202321] border-[#EAE4DC] hover:border-[#B38B45]"
                  }`}
                >
                  {age}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#202321] mb-2.5">
              2. Gift Budget
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                href={buildUrl({ budget: undefined })}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  !params.budget
                    ? "bg-[#202321] text-white border-[#202321]"
                    : "bg-[#FAF8F5] text-[#202321] border-[#EAE4DC] hover:border-[#B38B45]"
                }`}
              >
                Any Budget
              </Link>
              {BUDGET_OPTIONS.map((b) => (
                <Link
                  key={b.key}
                  href={buildUrl({ budget: params.budget === b.key ? undefined : b.key })}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    params.budget === b.key
                      ? "bg-[#202321] text-white border-[#202321]"
                      : "bg-[#FAF8F5] text-[#202321] border-[#EAE4DC] hover:border-[#B38B45]"
                  }`}
                >
                  {b.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#EAE4DC]">
            <Link
              href={buildUrl({ stem: stemOnly ? undefined : "true" })}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                stemOnly
                  ? "bg-emerald-700 text-white border-emerald-700"
                  : "bg-[#FAF8F5] text-[#202321] border-[#EAE4DC] hover:border-emerald-700"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>STEM &amp; Educational Only</span>
            </Link>

            <Link
              href="/shop"
              className="text-xs font-semibold text-[#9A6B00] hover:underline inline-flex items-center gap-1"
            >
              <span>Browse Full Catalog</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Curated Results */}
        {formattedProducts.length === 0 ? (
          <div className="bg-white p-10 rounded-2xl border border-[#EAE4DC] text-center">
            <p className="text-sm font-medium text-[#202321]">
              No in-stock gifts matched this exact combination.
            </p>
            <Link
              href="/gift-finder"
              className="mt-4 inline-block px-5 py-2 rounded-xl bg-[#202321] text-white text-xs font-semibold uppercase tracking-wider"
            >
              Reset Filters
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {formattedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
