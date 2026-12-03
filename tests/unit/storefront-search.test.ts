import { describe, it, expect } from "vitest";
import {
  buildProductSearchWhere,
  scoreProductSearchMatch,
} from "@/lib/storefront-search";

describe("Storefront Search Helper", () => {
  it("builds Prisma filter across name, description, category name, and active SKU", () => {
    const where = buildProductSearchWhere("  ring  ");
    expect(where.OR).toHaveLength(4);
    expect(where.OR).toEqual([
      { name: { contains: "ring", mode: "insensitive" } },
      { description: { contains: "ring", mode: "insensitive" } },
      { category: { name: { contains: "ring", mode: "insensitive" } } },
      {
        variants: {
          some: {
            isActive: true,
            sku: { contains: "ring", mode: "insensitive" },
          },
        },
      },
    ]);
  });

  it("ranks actual Rings strictly higher than earrings when searching 'ring'", () => {
    const ringProduct = {
      name: "Gold-Tone Crystal Bypass Anti-Tarnish Ring",
      category: { name: "Rings" },
      variants: [{ sku: "RA-RG-09" }],
    };
    const pendantRingProduct = {
      name: "Gold-Tone Interlocking Rings Anti-Tarnish Pendant Necklace",
      category: { name: "Necklaces & Pendants" },
      variants: [{ sku: "RA-NK-30" }],
    };
    const earringProduct = {
      name: "Gold-Tone Infinity Anti-Tarnish Necklace & Earrings Set",
      category: { name: "Earrings" },
      variants: [{ sku: "RA-ER-29" }],
    };

    const ringScore = scoreProductSearchMatch(ringProduct, "ring");
    const pendantScore = scoreProductSearchMatch(pendantRingProduct, "ring");
    const earringScore = scoreProductSearchMatch(earringProduct, "ring");

    expect(ringScore).toBeGreaterThan(pendantScore);
    expect(pendantScore).toBeGreaterThan(earringScore);
  });

  it("boosts SKU prefix/substring matches", () => {
    const skuMatch = {
      name: "Pastel Bloom Floral Claw Clips",
      category: { name: "Hair Clips" },
      variants: [{ sku: "RA-RG-01" }],
    };
    expect(scoreProductSearchMatch(skuMatch, "RA-RG-01")).toBeGreaterThan(0);
  });
});
