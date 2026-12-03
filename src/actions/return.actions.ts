"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { ReturnReason } from "@prisma/client";
import {
  createReturnRecord,
  inspectAndRestockReturnItem,
} from "@/services/return.service";
import { syncVariantStockToMarketplaces } from "@/services/marketplace.service";

export async function createReturnAction(data: {
  orderId: string;
  reason: ReturnReason;
  notes?: string;
  items: Array<{ orderItemId: string; receivedQuantity: number }>;
}) {
  try {
    const actor = await requireStaff();
    const record = await createReturnRecord({
      ...data,
      actorId: actor.id,
    });
    revalidatePath("/returns");
    revalidatePath("/orders");
    revalidatePath("/inventory");
    revalidatePath("/dashboard");
    return { success: true, data: record };
  } catch (error) {
    console.error("Failed to create return:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to log return.",
    };
  }
}

export async function inspectReturnItemAction(data: {
  returnItemId: string;
  sellableQuantity: number;
  damagedQuantity: number;
}) {
  try {
    const actor = await requireStaff();
    const result = await inspectAndRestockReturnItem({
      ...data,
      actorId: actor.id,
    });
    syncVariantStockToMarketplaces(result.variantId).catch(() => {});
    revalidatePath("/returns");
    revalidatePath("/orders");
    revalidatePath("/inventory");
    revalidatePath("/products");
    revalidatePath("/dashboard");
    return { success: true, data: result.savedItem };
  } catch (error) {
    console.error("Failed to inspect return item:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to inspect return item.",
    };
  }
}

