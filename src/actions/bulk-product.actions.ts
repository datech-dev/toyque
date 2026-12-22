"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import {
  bulkProductSchema,
  bulkProductUpdateSchema,
  type BulkProductInput,
  type BulkProductUpdateInput,
} from "@/lib/validations/bulk-product";
import {
  createBulkProduct,
  updateBulkProduct,
  deleteBulkProduct,
} from "@/services/bulk-buyer.service";
import { linkBulkProductPhotos } from "@/services/bulk-excel.service";

export type ActionResponse<T = unknown> = {
  success: boolean;
  data?: T;
  error?: string;
};

export async function createBulkProductAction(
  input: BulkProductInput
): Promise<ActionResponse<{ id: string }>> {
  try {
    await requireAdmin();
    const validated = bulkProductSchema.parse(input);
    const created = await createBulkProduct(validated);
    revalidatePath("/bulk-catalog");
    revalidatePath("/bulk");
    return { success: true, data: { id: created.id } };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to create bulk product";
    return { success: false, error: message };
  }
}

export async function updateBulkProductAction(
  id: string,
  input: BulkProductUpdateInput
): Promise<ActionResponse<{ id: string }>> {
  try {
    await requireAdmin();
    const validated = bulkProductUpdateSchema.parse(input);
    const updated = await updateBulkProduct(id, validated);
    revalidatePath("/bulk-catalog");
    revalidatePath("/bulk");
    return { success: true, data: { id: updated.id } };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to update bulk product";
    return { success: false, error: message };
  }
}

export async function toggleBulkProductAvailabilityAction(
  id: string,
  isAvailable: boolean
): Promise<ActionResponse> {
  try {
    await requireAdmin();
    await updateBulkProduct(id, { isAvailable });
    revalidatePath("/bulk-catalog");
    revalidatePath("/bulk");
    return { success: true };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to update availability";
    return { success: false, error: message };
  }
}

export async function deleteBulkProductAction(id: string): Promise<ActionResponse> {
  try {
    await requireAdmin();
    await deleteBulkProduct(id);
    revalidatePath("/bulk-catalog");
    revalidatePath("/bulk");
    return { success: true };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to delete bulk product";
    return { success: false, error: message };
  }
}

export async function linkBulkProductPhotosAction(
  entries: Array<{ filename: string; url: string }>
): Promise<
  ActionResponse<{
    matched: Array<{ code: string; name: string; filename: string; url: string }>;
    unmatched: string[];
  }>
> {
  try {
    await requireAdmin();
    const result = await linkBulkProductPhotos(entries);
    revalidatePath("/bulk-catalog");
    revalidatePath("/bulk");
    return { success: true, data: result };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to link uploaded photos";
    return { success: false, error: message };
  }
}
