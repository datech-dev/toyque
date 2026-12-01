import { describe, it, expect } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  lookupVariantByBarcode,
  generateMissingBarcodes,
} from "@/services/barcode.service";
import { createProduct } from "@/services/product.service";

describe("Barcode & SKU Integration Suite", () => {
  it("looks up variants accurately by barcode and fallback to SKU", async () => {
    // Pick an existing seeded variant
    const variant = await prisma.productVariant.findFirst({
      where: { barcode: { not: null } },
      include: { product: true },
    });

    if (!variant || !variant.barcode) {
      console.warn("No seeded variant with barcode found; skipping lookup test");
      return;
    }

    // 1. Exact barcode lookup
    const foundByBarcode = await lookupVariantByBarcode(variant.barcode);
    expect(foundByBarcode).not.toBeNull();
    expect(foundByBarcode?.variantId).toBe(variant.id);
    expect(foundByBarcode?.sku).toBe(variant.sku);

    // 2. Case-insensitive / whitespace trimmed lookup
    const foundCase = await lookupVariantByBarcode(`  ${variant.barcode.toLowerCase()}  `);
    expect(foundCase).not.toBeNull();
    expect(foundCase?.variantId).toBe(variant.id);

    // 3. Fallback lookup by SKU
    const foundBySku = await lookupVariantByBarcode(variant.sku);
    expect(foundBySku).not.toBeNull();
    expect(foundBySku?.variantId).toBe(variant.id);
  });

  it("strictly preserves existing valid barcodes during bulk generation", async () => {
    // Fetch a sample variant's current barcode
    const beforeVariant = await prisma.productVariant.findFirst({
      where: { barcode: { not: null } },
    });

    if (!beforeVariant) return;

    const initialBarcode = beforeVariant.barcode;

    // Run bulk generator
    const result = await generateMissingBarcodes();
    expect(result.preservedCount).toBeGreaterThanOrEqual(1);

    // Verify the barcode was not modified
    const afterVariant = await prisma.productVariant.findUnique({
      where: { id: beforeVariant.id },
    });

    expect(afterVariant?.barcode).toBe(initialBarcode);
  });

  it("enforces database uniqueness on SKU and barcode preventing collisions", async () => {
    const existing = await prisma.productVariant.findFirst({
      where: { barcode: { not: null } },
    });

    if (!existing || !existing.barcode) return;

    // Attempting to create a variant with duplicate SKU or barcode should fail via database constraint
    await expect(
      prisma.productVariant.create({
        data: {
          productId: existing.productId,
          variantName: "Duplicate SKU Test",
          sku: existing.sku, // Duplicate SKU
          barcode: `NEW-BARCODE-${Date.now()}`,
          costPrice: 100,
          sellingPrice: 200,
          availableQuantity: 10,
        },
      })
    ).rejects.toThrow();

    await expect(
      prisma.productVariant.create({
        data: {
          productId: existing.productId,
          variantName: "Duplicate Barcode Test",
          sku: `NEW-SKU-${Date.now()}`,
          barcode: existing.barcode, // Duplicate Barcode
          costPrice: 100,
          sellingPrice: 200,
          availableQuantity: 10,
        },
      })
    ).rejects.toThrow();
  });

  it("automatically generates default variant with SKU and barcode for optionless product", async () => {
    const category = await prisma.productCategory.findFirst();
    if (!category) return;

    const testProductName = `Optionless Test Product ${Date.now()}`;
    const newProduct = await createProduct({
      name: testProductName,
      description: "Automated test item",
      categoryId: category.id,
      purchaseCost: 150,
      baseSellingPrice: 299,
      variants: [], // Empty variants array
    });

    expect(newProduct).toBeDefined();
    expect(newProduct.variants.length).toBe(1);

    const defaultVariant = newProduct.variants[0];
    expect(defaultVariant.variantName).toBe("Standard");
    expect(defaultVariant.sku).toBeDefined();
    expect(defaultVariant.sku.length).toBeGreaterThan(0);
    expect(defaultVariant.barcode).toBeDefined();
    expect(defaultVariant.barcode).toBe(defaultVariant.sku);

    // Clean up test product
    await prisma.productVariant.deleteMany({ where: { productId: newProduct.id } });
    await prisma.product.delete({ where: { id: newProduct.id } });
  });
});
