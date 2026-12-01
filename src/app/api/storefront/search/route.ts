import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/**
 * Instant Search API for Ruha Aura Storefront.
 * Searches active products across name, category, and SKU.
 * Returns up to 8 matched items with prices, availability, and image.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q")?.trim() || "";

    if (!query || query.length < 2) {
      return NextResponse.json({ results: [] });
    }

    const products = await prisma.product.findMany({
      where: {
        isActive: true,
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { description: { contains: query, mode: "insensitive" } },
          { category: { name: { contains: query, mode: "insensitive" } } },
          {
            variants: {
              some: {
                sku: { contains: query, mode: "insensitive" },
              },
            },
          },
        ],
      },
      take: 8,
      include: {
        category: {
          select: { name: true, slug: true },
        },
        images: {
          take: 1,
          orderBy: { sortOrder: "asc" },
        },
        variants: {
          select: {
            id: true,
            sku: true,
            variantName: true,
            sellingPrice: true,
            mrp: true,
            availableQuantity: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const results = products.map((p) => {
      const minVariant = p.variants[0];
      const totalStock = p.variants.reduce((sum, v) => sum + v.availableQuantity, 0);

      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        sku: minVariant?.sku || p.slug,
        categoryName: p.category?.name || "Collection",
        price: minVariant ? Number(minVariant.sellingPrice) : 0,
        mrp: minVariant?.mrp ? Number(minVariant.mrp) : null,
        imageUrl: p.images[0]?.imageUrl || "/products/catalog/placeholder.webp",
        inStock: totalStock > 0,
        availableQuantity: totalStock,
      };
    });

    return NextResponse.json({ results });
  } catch (error) {
    console.error("Instant search error:", error);
    return NextResponse.json({ results: [], error: "Search failed" }, { status: 500 });
  }
}
