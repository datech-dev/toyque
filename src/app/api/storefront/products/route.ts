import { NextRequest, NextResponse } from "next/server";
import { getStorefrontProducts } from "@/services/storefront.service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const categorySlug = searchParams.get("category") || undefined;
    const ageParam = searchParams.get("age");
    const targetAgeGroup =
      ageParam && ageParam !== "All Ages" ? ageParam : undefined;
    const search = (searchParams.get("search") || searchParams.get("q") || "").trim() || undefined;
    const inStockOnly = searchParams.get("inStock") === "true";
    const minPriceParam = searchParams.get("minPrice");
    const maxPriceParam = searchParams.get("maxPrice");
    const minPrice = minPriceParam ? Number(minPriceParam) : undefined;
    const maxPrice = maxPriceParam ? Number(maxPriceParam) : undefined;
    const sortBy = (searchParams.get("sort") || "newest") as
      | "newest"
      | "price_asc"
      | "price_desc"
      | "popular";
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const pageSize = Math.min(48, Math.max(1, Number(searchParams.get("pageSize")) || 24));

    const { products, pagination } = await getStorefrontProducts({
      categorySlug,
      targetAgeGroup,
      search,
      minPrice,
      maxPrice,
      sortBy,
      inStockOnly,
      page,
      pageSize,
    });

    const formatted = products.map((p: any) => {
      const minVariant = p.variants[0];
      const totalStock = p.variants.reduce(
        (sum: number, v: any) => sum + v.availableQuantity,
        0
      );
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

    return NextResponse.json({
      products: formatted,
      pagination,
    });
  } catch (error) {
    console.error("Failed to fetch storefront products:", error);
    return NextResponse.json(
      { products: [], error: "Failed to load products." },
      { status: 500 }
    );
  }
}
