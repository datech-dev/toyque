import { describe, it, expect } from "vitest";

describe("Storefront Filters & Variant Attribute Resolution", () => {
  const sampleProducts = [
    {
      id: "p1",
      name: "Pastel Ribbon Hair Clips",
      category: "Hair clips",
      targetAgeGroup: "3-5 Years",
      variants: [
        { id: "v1", color: "Pastel Pink", sizeOrStyle: "Mini Clip", packCount: 2, price: 99, stock: 10 },
        { id: "v2", color: "Pastel Blue", sizeOrStyle: "Mini Clip", packCount: 2, price: 99, stock: 4 },
      ],
    },
    {
      id: "p2",
      name: "Wooden Sorting Toy Blocks",
      category: "Toys",
      targetAgeGroup: "0-2 Years",
      variants: [
        { id: "v3", color: "Multicolor", sizeOrStyle: "12 Blocks", packCount: 1, price: 499, stock: 15 },
      ],
    },
  ];

  it("filters products by target age group correctly", () => {
    const toddlerProducts = sampleProducts.filter((p) => p.targetAgeGroup === "0-2 Years");
    const preschoolProducts = sampleProducts.filter((p) => p.targetAgeGroup === "3-5 Years");

    expect(toddlerProducts.length).toBe(1);
    expect(toddlerProducts[0].name).toBe("Wooden Sorting Toy Blocks");

    expect(preschoolProducts.length).toBe(1);
    expect(preschoolProducts[0].name).toBe("Pastel Ribbon Hair Clips");
  });

  it("resolves structured variant attributes without string parsing display names", () => {
    const product = sampleProducts[0];
    const colorOptions = product.variants.map((v) => v.color);
    const styleOptions = Array.from(new Set(product.variants.map((v) => v.sizeOrStyle)));

    expect(colorOptions).toEqual(["Pastel Pink", "Pastel Blue"]);
    expect(styleOptions).toEqual(["Mini Clip"]);
  });

  it("computes accurate stock badge states based on threshold", () => {
    const getStockBadge = (availableQty: number) => {
      if (availableQty <= 0) return { label: "Out of Stock", variant: "ruby" };
      if (availableQty < 5) return { label: `Only ${availableQty} Left`, variant: "amber" };
      return { label: "In Stock", variant: "emerald" };
    };

    expect(getStockBadge(10)).toEqual({ label: "In Stock", variant: "emerald" });
    expect(getStockBadge(4)).toEqual({ label: "Only 4 Left", variant: "amber" });
    expect(getStockBadge(0)).toEqual({ label: "Out of Stock", variant: "ruby" });
  });
});

