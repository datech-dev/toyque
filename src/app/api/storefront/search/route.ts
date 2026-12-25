import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { buildProductSearchWhere, scoreProductSearchMatch } from "@/lib/storefront-search";
import { normalizeSearchQuery, isBotUserAgent } from "@/lib/analytics";
import {
  checkPersistentRateLimit,
  getClientIp,
  RateLimits,
} from "@/lib/rate-limiter";

export const dynamic = "force-dynamic";

/**
 * Instant Search API for Toyque Storefront.
 * Searches active products across name, description, category, and SKU.
 * Ranks exact/whole-word title and category matches above substring matches,
 * returning up to 8 items with prices, availability, and image.
 */
export async function GET(request: NextRequest) {
  try {
    const ip = getClientIp(request.headers);
    const rate = await checkPersistentRateLimit(
      `search:${ip}`,
      RateLimits.STOREFRONT_SEARCH.limit,
      RateLimits.STOREFRONT_SEARCH.windowSeconds
    );
    if (!rate.allowed) {
      return NextResponse.json(
        { results: [], error: "Search rate limit exceeded. Please slow down." },
        { status: 429 }
      );
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q")?.trim() || "";

    if (!query || query.length < 2) {
      return NextResponse.json({ results: [] });
    }

    const candidates = await prisma.product.findMany({
      where: {
        isActive: true,
        variants: { some: { isActive: true } },
        AND: [buildProductSearchWhere(query)],
      },
      take: 100,
      include: {
        category: {
          select: { name: true, slug: true },
        },
        images: {
          take: 1,
          orderBy: { sortOrder: "asc" },
        },
        variants: {
          where: { isActive: true },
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

    const ranked = [...candidates]
      .sort(
        (a, b) =>
          scoreProductSearchMatch(b, query) - scoreProductSearchMatch(a, query)
      )
      .slice(0, 8);

    const results = ranked.map((p) => {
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

    // Non-blocking search analytics log (including zero-result queries)
    const userAgent = request.headers.get("user-agent") || "";
    if (!isBotUserAgent(userAgent)) {
      const normalized = normalizeSearchQuery(query);
      if (normalized.length >= 2) {
        prisma.searchQueryLog
          .create({
            data: {
              query: normalized,
              rawQuery: query.slice(0, 160),
              source: "OVERLAY",
              resultsCount: candidates.length,
            },
          })
          .catch(() => {});
      }
    }

    return NextResponse.json({ results });
  } catch (error) {
    console.error("Instant search error:", error);
    return NextResponse.json({ results: [], error: "Search failed" }, { status: 500 });
  }
}
