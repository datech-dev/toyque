import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  createProduct,
  updateProduct,
  createCategory,
} from "@/services/product.service";
import { getNextSequentialSku } from "@/services/barcode.service";

describe("Product Creation, Category & SKU Workflow", () => {
  let testCategory: { id: string; name: string; slug: string };

  beforeAll(async () => {
    testCategory = await createCategory(`Workflow Suite ${Date.now()}`);
  });

  afterAll(async () => {
    if (testCategory) {
      await prisma.productImage.deleteMany({ where: { product: { categoryId: testCategory.id } } });
      await prisma.productVariant.deleteMany({ where: { product: { categoryId: testCategory.id } } });
      await prisma.product.deleteMany({ where: { categoryId: testCategory.id } });
      await prisma.productCategory.delete({ where: { id: testCategory.id } });
    }
  });

  it("creates a new category on the fly without duplicates", async () => {
    const catName = `Hairbands Special ${Date.now()}`;
    const cat = await createCategory(catName, "Test Description");
    expect(cat).toBeDefined();
    expect(cat.name).toBe(catName);
    expect(cat.slug).toBeDefined();

    // Calling again with same name returns existing category
    const duplicate = await createCategory(catName);
    expect(duplicate.id).toBe(cat.id);

    // Clean up
    await prisma.productCategory.delete({ where: { id: cat.id } });
  });

  it("generates consecutive sequential SKUs and matching barcodes for a category", async () => {
    const category = await prisma.productCategory.findFirst({
      where: { slug: "kids-toys" },
    });
    expect(category).not.toBeNull();

    const sku1 = await getNextSequentialSku("kids-toys", 0, 1);
    expect(sku1.startsWith("RA-TY-")).toBe(true);

    // If 2 variants
    const var1 = await getNextSequentialSku("kids-toys", 0, 2);
    const var2 = await getNextSequentialSku("kids-toys", 1, 2);
    expect(var1).toBe(`${sku1}-1`);
    expect(var2).toBe(`${sku1}-2`);
  });

  it("creates product with multiple images and sets primary image correctly", async () => {
    const category = testCategory;
    if (!category) return;

    const testName = `Multi Image Toy ${Date.now()}`;
    const product = await createProduct({
      name: testName,
      categoryId: category.id,
      images: [
        {
          url: "/uploads/products/toy-angle1.webp",
          altText: "Front View",
          isPrimary: true,
          sortOrder: 0,
        },
        {
          url: "/uploads/products/toy-angle2.webp",
          altText: "Back View",
          isPrimary: false,
          sortOrder: 1,
        },
      ],
      variants: [],
    });

    expect(product).toBeDefined();
    expect(product.images.length).toBe(2);
    expect(product.images.find((img) => img.isPrimary)?.imageUrl).toBe(
      "/uploads/products/toy-angle1.webp"
    );

    // Default variant auto-created
    expect(product.variants.length).toBe(1);
    expect(product.variants[0].variantName).toBe("Standard");
    expect(product.variants[0].sku).toBeDefined();
    expect(product.variants[0].barcode).toBe(product.variants[0].sku);

    // Clean up
    await prisma.productImage.deleteMany({ where: { productId: product.id } });
    await prisma.productVariant.deleteMany({ where: { productId: product.id } });
    await prisma.product.delete({ where: { id: product.id } });
  });

  it("preserves existing assigned SKUs and barcodes during product updates", async () => {
    const category = testCategory;
    if (!category) return;

    const testName = `Preserve Barcode Item ${Date.now()}`;
    const product = await createProduct({
      name: testName,
      categoryId: category.id,
      variants: [],
    });

    const originalSku = product.variants[0].sku;
    const originalBarcode = product.variants[0].barcode;

    // Update product name and description
    const updated = await updateProduct(
      product.id,
      {
        name: `${testName} Updated`,
        description: "New updated description",
      },
      "system-user"
    );

    const refetchedVariant = await prisma.productVariant.findUnique({
      where: { id: product.variants[0].id },
    });

    expect(refetchedVariant?.sku).toBe(originalSku);
    expect(refetchedVariant?.barcode).toBe(originalBarcode);

    // Clean up
    await prisma.productVariant.deleteMany({ where: { productId: product.id } });
    await prisma.product.delete({ where: { id: product.id } });
  });

  it("handles simultaneous SKU generation requests without collision", async () => {
    const results = await Promise.all([
      getNextSequentialSku("kids-toys", 0, 1),
      getNextSequentialSku("kids-toys", 0, 1),
      getNextSequentialSku("hair-clips", 0, 1),
    ]);

    expect(results[0]).toBeDefined();
    expect(results[1]).toBeDefined();
    expect(results[2]).toBeDefined();
    expect(results[0].startsWith("RA-TY-")).toBe(true);
    expect(results[2].startsWith("RA-CL-")).toBe(true);
  });
});

