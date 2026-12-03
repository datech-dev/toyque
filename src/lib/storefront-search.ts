import type { Prisma } from "@prisma/client";

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Shared Prisma filter for storefront product searches across
 * product name, description, category name, and active variant SKU.
 */
export function buildProductSearchWhere(rawTerm: string): Prisma.ProductWhereInput {
  const term = rawTerm.trim();
  return {
    OR: [
      { name: { contains: term, mode: "insensitive" } },
      { description: { contains: term, mode: "insensitive" } },
      { category: { name: { contains: term, mode: "insensitive" } } },
      {
        variants: {
          some: {
            isActive: true,
            sku: { contains: term, mode: "insensitive" },
          },
        },
      },
    ],
  };
}

interface SearchRankableProduct {
  name: string;
  category?: { name?: string | null } | null;
  variants?: Array<{ sku?: string | null }>;
}

/**
 * Scores a product match so exact/whole-word title and category matches
 * (e.g., "Ring" / "Rings") rank above incidental substrings (e.g., "Earrings").
 */
export function scoreProductSearchMatch(
  product: SearchRankableProduct,
  rawTerm: string
): number {
  const term = rawTerm.trim().toLowerCase();
  if (!term) return 0;

  const escaped = escapeRegExp(term);
  const wordRegex = new RegExp(`\\b${escaped}s?\\b`, "i");
  const prefixWordRegex = new RegExp(`\\b${escaped}`, "i");

  const name = product.name || "";
  const categoryName = product.category?.name || "";

  let score = 0;

  if (wordRegex.test(name)) {
    score += 120;
  } else if (prefixWordRegex.test(name)) {
    score += 70;
  } else if (name.toLowerCase().includes(term)) {
    score += 20;
  }

  if (wordRegex.test(categoryName)) {
    score += 100;
  } else if (prefixWordRegex.test(categoryName)) {
    score += 60;
  } else if (categoryName.toLowerCase().includes(term)) {
    score += 15;
  }

  if (product.variants?.some((v) => v.sku?.toLowerCase().includes(term))) {
    score += 80;
  }

  return score;
}
