"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireStaff } from "@/lib/auth";
import {
  archivePimProduct,
  duplicatePimProduct,
  PimProductSaveInput,
  upsertPimProduct,
} from "@/services/pim-product.service";

export async function savePimProductAction(input: PimProductSaveInput) {
  try {
    const user = await requireAdmin();
    const product = await upsertPimProduct(input, user.id);
    revalidatePath("/products");
    revalidatePath("/shop");
    revalidatePath(`/product/${product.id}`);
    return { success: true, data: product };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save product.",
    };
  }
}

export async function duplicatePimProductAction(productId: string) {
  try {
    const user = await requireAdmin();
    const copy = await duplicatePimProduct(productId, user.id);
    revalidatePath("/products");
    return { success: true, data: copy };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to duplicate product.",
    };
  }
}

export async function archivePimProductAction(productId: string) {
  try {
    const user = await requireAdmin();
    await archivePimProduct(productId, user.id);
    revalidatePath("/products");
    revalidatePath("/shop");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to archive product.",
    };
  }
}

export async function checkSkuUniquenessAction(sku: string, excludeVariantId?: string) {
  try {
    await requireStaff();
    const clean = sku.trim().toUpperCase();
    if (!clean) return { available: false };
    const existing = await prisma.productVariant.findFirst({
      where: {
        sku: clean,
        ...(excludeVariantId ? { id: { not: excludeVariantId } } : {}),
      },
      select: { id: true },
    });
    return { available: !existing };
  } catch {
    return { available: false };
  }
}
