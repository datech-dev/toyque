"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { processPosCounterSale, PosCounterSaleInput } from "@/services/pos.service";

export async function processPosSaleAction(data: PosCounterSaleInput) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized. Please sign in." };
  }

  try {
    const saleResult = await processPosCounterSale({
      ...data,
      cashierUserId: session.user.id,
    });

    revalidatePath("/orders");
    revalidatePath("/inventory");
    revalidatePath("/dashboard");
    revalidatePath("/pos");

    return { success: true, data: saleResult };
  } catch (error) {
    console.error("POS Sale checkout failed:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "POS transaction failed.",
    };
  }
}

