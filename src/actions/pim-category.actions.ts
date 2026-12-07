"use server";

import { revalidatePath } from "next/cache";
import { AttributeDataType } from "@prisma/client";
import { requireAdmin, requireStaff } from "@/lib/auth";
import {
  createPimCategory,
  getEffectiveCategoryAttributes,
  getPimCategoriesTree,
  seedDefaultToyCategorySchemas,
  upsertCategoryAttributeSchema,
} from "@/services/pim-category.service";

export async function getPimCategoriesAction() {
  try {
    await requireStaff();
    const categories = await getPimCategoriesTree();
    return { success: true, data: categories };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to load categories.",
    };
  }
}

export async function getCategoryAttributesAction(categoryId: string) {
  try {
    await requireStaff();
    const attrs = await getEffectiveCategoryAttributes(categoryId);
    return { success: true, data: attrs };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to load category attributes.",
    };
  }
}

export async function createPimCategoryAction(input: {
  name: string;
  code?: string;
  description?: string;
  parentId?: string | null;
}) {
  try {
    await requireAdmin();
    const created = await createPimCategory(input);
    revalidatePath("/products");
    revalidatePath("/products/categories");
    return { success: true, data: created };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create category.",
    };
  }
}

export async function saveCategoryAttributeSchemaAction(
  categoryId: string,
  attributes: Array<{
    code: string;
    name: string;
    label: string;
    dataType: AttributeDataType;
    isRequired?: boolean;
    unit?: string | null;
    allowedValues?: string[] | null;
    isFilterable?: boolean;
    isSearchable?: boolean;
    isVisibleOnStorefront?: boolean;
    displayOrder?: number;
  }>
) {
  try {
    await requireAdmin();
    const updated = await upsertCategoryAttributeSchema(categoryId, attributes);
    revalidatePath("/products/categories");
    revalidatePath("/products/new");
    return { success: true, data: updated };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save attribute schema.",
    };
  }
}

export async function seedToyCategorySchemasAction() {
  try {
    await requireAdmin();
    await seedDefaultToyCategorySchemas();
    revalidatePath("/products/categories");
    revalidatePath("/products");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to seed toy schemas.",
    };
  }
}
