"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { intakeStock, intakeBatchStock, adjustStock } from "@/services/inventory.service";
import { syncVariantStockToMarketplaces } from "@/services/marketplace.service";

export async function intakeStockAction(data: {
  variantId: string;
  quantity: number;
  unitCostPrice?: number;
  referenceNumber: string;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized. Please sign in." };
  }

  try {
    const result = await intakeStock({
      ...data,
      userId: session.user.id,
    });
    syncVariantStockToMarketplaces(data.variantId).catch(() => {});
    revalidatePath("/inventory");
    revalidatePath("/products");
    revalidatePath("/dashboard");
    return { success: true, data: result };
  } catch (error) {
    console.error("Failed to intake stock:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to intake stock",
    };
  }
}

export async function intakeBatchStockAction(data: {
  referenceNumber: string;
  supplierName?: string;
  notes?: string;
  items: Array<{
    variantId: string;
    quantity: number;
    unitCostPrice?: number;
  }>;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized. Please sign in." };
  }

  try {
    const result = await intakeBatchStock({
      ...data,
      userId: session.user.id,
    });
    for (const item of data.items) {
      syncVariantStockToMarketplaces(item.variantId).catch(() => {});
    }
    revalidatePath("/inventory");
    revalidatePath("/products");
    revalidatePath("/dashboard");
    return { success: true, data: result };
  } catch (error) {
    console.error("Failed to create purchase order:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create purchase order",
    };
  }
}

export async function adjustStockAction(data: {
  variantId: string;
  deltaQuantity: number;
  isDamagedWriteOff?: boolean;
  reason: string;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized. Please sign in." };
  }

  try {
    await adjustStock({
      ...data,
      userId: session.user.id,
    });
    syncVariantStockToMarketplaces(data.variantId).catch(() => {});
    revalidatePath("/inventory");
    revalidatePath("/products");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Failed to adjust stock:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to adjust stock",
    };
  }
}
