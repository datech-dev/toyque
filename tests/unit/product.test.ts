import { describe, it, expect } from "vitest";
import {
  productCreateSchema,
  productSearchSchema,
  productVariantSchema,
} from "@/lib/validations/product";

describe("Product Catalog Validation & Business Logic", () => {
  it("should validate a complete Ruha Aura product with variant matrix", () => {
    const validProduct = {
      name: "Handcrafted Wooden Stacking Rainbow Toy",
      slug: "wooden-stacking-rainbow",
      categoryId: "cat-toys",
      description: "Non-toxic organic beechwood nesting arches for creative play",
      material: "Beechwood",
      dimensions: "30 x 15 x 7 cm",
      targetAgeGroup: "2-5Y",
      isActive: true,
      images: [
        {
          url: "/products/catalog/wooden_rainbow.webp",
          altText: "Rainbow stacking set front view",
          isPrimary: true,
          sortOrder: 0,
        },
      ],
      variants: [
        {
          sku: "RA-TOY-RNBW-01",
          variantName: "Pastel Rainbow",
          color: "Pastel",
          sizeOrStyle: "Standard",
          packCount: 1,
          costPrice: 450,
          sellingPrice: 899,
          mrp: 1299,
          barcode: "8901234567890",
          availableQuantity: 25,
          isActive: true,
        },
      ],
    };

    const parsed = productCreateSchema.safeParse(validProduct);
    expect(parsed.success).toBe(true);
  });

  it("should reject product with missing category or invalid prices", () => {
    const invalidProduct = {
      name: "Wooden Toy",
      slug: "toy",
      categoryId: "", // empty
      variants: [
        {
          sku: "X",
          variantName: "Default",
          costPrice: -50, // invalid negative
          sellingPrice: 0, // invalid zero
        },
      ],
    };

    const parsed = productCreateSchema.safeParse(invalidProduct);
    expect(parsed.success).toBe(false);
  });

  it("should parse product search query parameters", () => {
    const query = {
      search: "rainbow",
      targetAgeGroup: "2-5Y",
      stockStatus: "low_stock",
      page: "1",
      pageSize: "20",
      sortBy: "name",
      sortOrder: "asc",
    };

    const parsed = productSearchSchema.safeParse(query);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.sortBy).toBe("name");
      expect(parsed.data.stockStatus).toBe("low_stock");
      expect(parsed.data.targetAgeGroup).toBe("2-5Y");
    }
  });

  it("should validate product variant schema attributes", () => {
    const variant = {
      sku: "RA-ACC-BOW-PNK",
      variantName: "Blush Pink Bow",
      color: "Blush Pink",
      sizeOrStyle: "One Size",
      packCount: 2,
      costPrice: 80,
      sellingPrice: 199,
      mrp: 299,
      availableQuantity: 50,
    };

    const parsed = productVariantSchema.safeParse(variant);
    expect(parsed.success).toBe(true);
  });
});
