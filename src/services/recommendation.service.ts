import { prisma } from "@/lib/prisma";
import {
  calculateChildAge,
  getChildAgeSegment,
  type ChildAgeSegmentKey,
} from "@/lib/child-age";
import { resolveOrCreateCustomerForUser } from "@/services/customer-account.service";

export interface RecommendedProductCard {
  id: string;
  sku: string;
  name: string;
  price: number;
  salePrice: number | null;
  availableQuantity: number;
  category: { name: string; slug: string } | null;
  targetAgeGroup: string | null;
  primaryImage: string;
  secondaryImage: string | null;
  matchReason: "AGE_AND_INTEREST" | "INTEREST" | "AGE" | "POPULAR";
}

export interface ChildRecommendationsResult {
  child: {
    id: string;
    childName: string | null;
    ageFormatted: string;
    ageSegment: {
      key: ChildAgeSegmentKey;
      label: string;
      rangeLabel: string;
    };
    interestCategoryNames: string[];
  };
  products: RecommendedProductCard[];
}

function serializeProduct(
  p: any,
  matchReason: RecommendedProductCard["matchReason"]
): RecommendedProductCard {
  const minVariant = p.variants?.[0];
  const totalStock = (p.variants ?? []).reduce(
    (sum: number, v: any) => sum + (v.availableQuantity || 0),
    0
  );
  return {
    id: p.id,
    sku: minVariant?.sku || p.slug,
    name: p.name,
    price: minVariant ? Number(minVariant.sellingPrice) : 0,
    salePrice: minVariant?.mrp ? Number(minVariant.mrp) : null,
    availableQuantity: totalStock,
    category: p.category ? { name: p.category.name, slug: p.category.slug } : null,
    targetAgeGroup: p.targetAgeGroup || null,
    primaryImage: p.images?.[0]?.imageUrl || "/products/catalog/placeholder.webp",
    secondaryImage: p.images?.[1]?.imageUrl || p.images?.[0]?.imageUrl || null,
    matchReason,
  };
}

/**
 * Pure ranking helper to prioritize real catalog products matching BOTH
 * the child's age group and selected toy interests, then interest-only,
 * then age-only, then popular fallback.
 */
export function rankRecommendedProducts<
  T extends {
    id: string;
    targetAgeGroup: string | null;
    categoryId: string;
    subcategoryId: string | null;
  },
>(
  candidates: T[],
  matchingAgeGroups: readonly string[],
  interestCategoryIds: readonly string[],
  limit = 8
): Array<{ product: T; matchReason: RecommendedProductCard["matchReason"] }> {
  const ageSet = new Set(matchingAgeGroups.map((a) => a.toLowerCase().trim()));
  const interestSet = new Set(interestCategoryIds);

  const ranked = candidates.map((product) => {
    const productAge = (product.targetAgeGroup || "").toLowerCase().trim();
    const matchesAge = Boolean(productAge) && ageSet.has(productAge);
    const matchesInterest =
      interestSet.size > 0 &&
      (interestSet.has(product.categoryId) ||
        Boolean(product.subcategoryId && interestSet.has(product.subcategoryId)));

    let score = 0;
    let matchReason: RecommendedProductCard["matchReason"] = "POPULAR";
    if (matchesAge && matchesInterest) {
      score = 3;
      matchReason = "AGE_AND_INTEREST";
    } else if (matchesInterest) {
      score = 2;
      matchReason = "INTEREST";
    } else if (matchesAge) {
      score = 1;
      matchReason = "AGE";
    }

    return { product, score, matchReason };
  });

  ranked.sort((a, b) => b.score - a.score);
  return ranked.slice(0, limit).map(({ product, matchReason }) => ({
    product,
    matchReason,
  }));
}

/**
 * Fetch personalised toy recommendations for a specific child belonging to the
 * authenticated parent account. Uses ONLY existing active in-stock products
 * from the database. Never exposes another customer's child data.
 */
export async function getRecommendationsForChild(
  userId: string,
  childId?: string,
  limit = 8
): Promise<ChildRecommendationsResult | null> {
  const customer = await resolveOrCreateCustomerForUser(userId);

  const child = childId
    ? await prisma.customerChild.findFirst({
        where: { id: childId, customerId: customer.id },
        include: {
          interests: {
            include: {
              category: { select: { id: true, name: true, slug: true } },
            },
          },
        },
      })
    : await prisma.customerChild.findFirst({
        where: { customerId: customer.id },
        orderBy: [{ dateOfBirth: "desc" }, { createdAt: "desc" }],
        include: {
          interests: {
            include: {
              category: { select: { id: true, name: true, slug: true } },
            },
          },
        },
      });

  if (!child) return null;

  const age = calculateChildAge(child.dateOfBirth);
  const ageSegment = getChildAgeSegment(child.dateOfBirth);
  const interestCategoryIds = child.interests.map((i) => i.categoryId);
  const interestCategoryNames = child.interests.map((i) => i.category.name);

  const orConditions: any[] = [];
  if (interestCategoryIds.length > 0) {
    orConditions.push(
      { categoryId: { in: interestCategoryIds } },
      { subcategoryId: { in: interestCategoryIds } }
    );
  }
  if (ageSegment.productAgeGroups.length > 0) {
    orConditions.push({
      targetAgeGroup: { in: [...ageSegment.productAgeGroups] },
    });
  }

  const productSelectInclude = {
    category: { select: { id: true, name: true, slug: true } },
    images: { orderBy: { sortOrder: "asc" as const }, take: 2 },
    variants: {
      where: { isActive: true, availableQuantity: { gt: 0 } },
      orderBy: { sellingPrice: "asc" as const },
      select: {
        sku: true,
        sellingPrice: true,
        mrp: true,
        availableQuantity: true,
      },
    },
  };

  const candidates = await prisma.product.findMany({
    where: {
      isActive: true,
      deletedAt: null,
      variants: { some: { isActive: true, availableQuantity: { gt: 0 } } },
      ...(orConditions.length > 0 ? { OR: orConditions } : {}),
    },
    include: productSelectInclude,
    take: 60,
    orderBy: { createdAt: "desc" },
  });

  // Top up with active in-stock products if strict match returned fewer than `limit`
  let combined = [...candidates];
  if (combined.length < limit) {
    const existingIds = combined.map((c) => c.id);
    const fallback = await prisma.product.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        id: { notIn: existingIds },
        variants: { some: { isActive: true, availableQuantity: { gt: 0 } } },
      },
      include: productSelectInclude,
      take: limit - combined.length,
      orderBy: { createdAt: "desc" },
    });
    combined = [...combined, ...fallback];
  }

  const ranked = rankRecommendedProducts(
    combined,
    ageSegment.productAgeGroups,
    interestCategoryIds,
    limit
  );

  return {
    child: {
      id: child.id,
      childName: child.childName,
      ageFormatted: age.formatted,
      ageSegment: {
        key: ageSegment.key,
        label: ageSegment.label,
        rangeLabel: ageSegment.rangeLabel,
      },
      interestCategoryNames,
    },
    products: ranked.map(({ product, matchReason }) =>
      serializeProduct(product, matchReason)
    ),
  };
}
