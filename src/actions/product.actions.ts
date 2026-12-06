"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import {
  productCreateSchema,
  productUpdateSchema,
  ProductCreateInput,
  ProductUpdateInput,
} from "@/lib/validations/product";
import {
  createProduct,
  updateProduct,
  deleteProduct,
  bulkDeleteProducts,
  createCategory,
  deleteCategory,
} from "@/services/product.service";
import { getNextSequentialSku } from "@/services/barcode.service";
import { prisma } from "@/lib/prisma";

export async function createProductAction(data: ProductCreateInput) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized. Please sign in." };
  }

  const parsed = productCreateSchema.safeParse(data);
  if (!parsed.success) {
    return {
      success: false,
      error: "Validation failed",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const product = await createProduct(parsed.data, session.user.id);
    revalidatePath("/products");
    revalidatePath("/");
    return { success: true, data: product };
  } catch (error) {
    console.error("Failed to create product:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create product.",
    };
  }
}

export async function updateProductAction(id: string, data: ProductUpdateInput) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized. Please sign in." };
  }

  const parsed = productUpdateSchema.safeParse(data);
  if (!parsed.success) {
    return {
      success: false,
      error: "Validation failed",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const product = await updateProduct(id, parsed.data, session.user.id);
    revalidatePath("/products");
    revalidatePath(`/products/${id}`);
    return { success: true, data: product };
  } catch (error) {
    console.error("Failed to update product:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update product.",
    };
  }
}

export async function deleteProductAction(id: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized. Please sign in." };
  }

  try {
    await deleteProduct(id, session.user.id);
    revalidatePath("/products");
    revalidatePath("/shop");
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to delete product:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete product.",
    };
  }
}

export async function bulkDeleteProductsAction(ids: string[]) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized. Please sign in." };
  }

  if (!Array.isArray(ids) || ids.length === 0) {
    return { success: false, error: "Please select at least one product to delete." };
  }

  try {
    const result = await bulkDeleteProducts(ids, session.user.id);
    revalidatePath("/products");
    revalidatePath("/shop");
    revalidatePath("/");
    return { success: true, count: result.count };
  } catch (error) {
    console.error("Failed to bulk delete products:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to bulk delete products.",
    };
  }
}

export async function createCategoryAction(name: string, description?: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized. Please sign in." };
  }

  if (!name || name.trim().length < 2) {
    return { success: false, error: "Category name must be at least 2 characters." };
  }

  try {
    const category = await createCategory(name, description);
    revalidatePath("/products");
    revalidatePath("/products/new");
    return { success: true, data: category };
  } catch (error) {
    console.error("Failed to create category:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create category.",
    };
  }
}

export async function deleteCategoryAction(id: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized. Please sign in." };
  }

  try {
    await deleteCategory(id, session.user.id);
    revalidatePath("/products");
    revalidatePath("/products/new");
    revalidatePath("/shop");
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to delete category:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete category.",
    };
  }
}

export async function getNextSkuAction(
  categoryId: string,
  variantIndex: number = 0,
  totalCount: number = 1
) {
  try {
    const category = await prisma.productCategory.findUnique({
      where: { id: categoryId },
      select: { slug: true, name: true },
    });

    const categorySlugOrName = category?.slug || category?.name || "general";
    const sku = await getNextSequentialSku(categorySlugOrName, variantIndex, totalCount);
    return { success: true, sku, barcode: sku };
  } catch (error) {
    console.error("Failed to generate next SKU:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to compute next SKU.",
    };
  }
}
