import { describe, it, expect } from "vitest";
import {
  buildProductSearchWhere,
  scoreProductSearchMatch,
} from "@/lib/storefront-search";

describe("Storefront Search Helper", () => {
  it("builds multi-token Prisma filter supporting spaces, punctuation, SKU, and color", () => {
    const single = buildProductSearchWhere("  clip  ");
    expect(Array.isArray(single.OR)).toBe(true);
    expect(single.OR!.length).toBeGreaterThanOrEqual(4);

    const multi = buildProductSearchWhere("kids toys");
    expect(Array.isArray(multi.AND)).toBe(true);
    expect(multi.AND).toHaveLength(2);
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

  it("scores multi-word queries like 'gold bracelet' cleanly", () => {
    const goldBracelet = {
      name: "Gold-Tone Floral Resin Charm Bracelet for Women",
      category: { name: "Bracelets & Bangles" },
      variants: [{ sku: "RA-BR-01" }],
    };
    const silverBracelet = {
      name: "Silver Charm Bracelet",
      category: { name: "Bracelets & Bangles" },
      variants: [{ sku: "RA-BR-02" }],
    };

    expect(scoreProductSearchMatch(goldBracelet, "gold bracelet")).toBeGreaterThan(
      scoreProductSearchMatch(silverBracelet, "gold bracelet")
    );
  });

  it("boosts SKU matches", () => {
    const skuMatch = {
      name: "Pastel Bloom Floral Claw Clips",
      category: { name: "Hair Clips" },
      variants: [{ sku: "RA-RG-01" }],
    };
    expect(scoreProductSearchMatch(skuMatch, "RA-RG-01")).toBeGreaterThan(0);
  });
});
