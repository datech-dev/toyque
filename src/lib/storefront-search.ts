import type { Prisma } from "@prisma/client";

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeTokenVariants(token: string): string[] {
  const lower = token.toLowerCase();
  const variants = new Set<string>([lower]);

  if (lower.endsWith("ies") && lower.length > 4) {
    variants.add(`${lower.slice(0, -3)}y`);
  } else if (lower.endsWith("es") && lower.length > 4 && !lower.endsWith("sses")) {
    variants.add(lower.slice(0, -2));
    variants.add(lower.slice(0, -1));
  } else if (lower.endsWith("s") && lower.length > 3 && !lower.endsWith("ss")) {
    variants.add(lower.slice(0, -1));
  }

  return Array.from(variants);
}

export function extractSearchTokens(rawTerm: string): string[] {
  const tokens = rawTerm
    .trim()
    .split(/[^a-z0-9-]+/i)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);

  if (tokens.length > 0) return tokens;
  const trimmed = rawTerm.trim();
  return trimmed ? [trimmed] : [];
}

function buildSingleTokenOr(token: string): Prisma.ProductWhereInput {
  const variants = normalizeTokenVariants(token);
  const orClauses: Prisma.ProductWhereInput[] = [];

  for (const term of variants) {
    orClauses.push(
      { name: { contains: term, mode: "insensitive" } },
      { description: { contains: term, mode: "insensitive" } },
      { category: { name: { contains: term, mode: "insensitive" } } },
      {
        variants: {
          some: {
            isActive: true,
            OR: [
              { sku: { contains: term, mode: "insensitive" } },
              { color: { contains: term, mode: "insensitive" } },
              { variantName: { contains: term, mode: "insensitive" } },
            ],
          },
        },
      }
    );
  }

  return { OR: orClauses };
}

/**
 * Shared Prisma filter for storefront product searches across product name,
 * description, category name, and active variant SKU/color/name.
 * Supports multi-word queries ("gold bracelet", "kids toys") and singular/plural stems.
 */
export function buildProductSearchWhere(rawTerm: string): Prisma.ProductWhereInput {
  const tokens = extractSearchTokens(rawTerm);
  if (tokens.length <= 1) {
    return buildSingleTokenOr(tokens[0] || rawTerm.trim());
  }

  return {
    AND: tokens.map(buildSingleTokenOr),
  };
}

interface SearchRankableProduct {
  name: string;
  category?: { name?: string | null } | null;
  variants?: Array<{ sku?: string | null; color?: string | null; variantName?: string | null }>;
}

/**
 * Scores a product match so exact/whole-word title and category matches
 * rank strictly above incidental substring matches (e.g., "Ring" > "Earrings").
 */
export function scoreProductSearchMatch(
  product: SearchRankableProduct,
  rawTerm: string
): number {
  const trimmed = rawTerm.trim().toLowerCase();
  if (!trimmed) return 0;

  const name = product.name || "";
  const categoryName = product.category?.name || "";
  const tokens = extractSearchTokens(trimmed);

  let score = 0;

  // Full phrase boost
  const escapedPhrase = escapeRegExp(trimmed);
  if (new RegExp(`\\b${escapedPhrase}s?\\b`, "i").test(name)) {
    score += 120;
  } else if (name.toLowerCase().includes(trimmed)) {
    score += 50;
  }

  if (new RegExp(`\\b${escapedPhrase}s?\\b`, "i").test(categoryName)) {
    score += 100;
  } else if (categoryName.toLowerCase().includes(trimmed)) {
    score += 40;
  }

  // Per-token scoring for multi-word queries & plural/singular stems
  for (const token of tokens) {
    for (const variant of normalizeTokenVariants(token)) {
      const escaped = escapeRegExp(variant);
      const wordRegex = new RegExp(`\\b${escaped}s?\\b`, "i");
      const prefixRegex = new RegExp(`\\b${escaped}`, "i");

      if (wordRegex.test(name)) {
        score += 60;
        break;
      } else if (prefixRegex.test(name)) {
        score += 35;
        break;
      }
    }

    for (const variant of normalizeTokenVariants(token)) {
      const escaped = escapeRegExp(variant);
      const wordRegex = new RegExp(`\\b${escaped}s?\\b`, "i");
      if (wordRegex.test(categoryName)) {
        score += 50;
        break;
      }
    }

    if (
      product.variants?.some(
        (v) =>
          v.sku?.toLowerCase().includes(token.toLowerCase()) ||
          v.color?.toLowerCase().includes(token.toLowerCase()) ||
          v.variantName?.toLowerCase().includes(token.toLowerCase())
      )
    ) {
      score += 40;
    }
  }

  return score;
}
