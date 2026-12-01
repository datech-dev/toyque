"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { processTwoStepRefund, generateInvoiceUrl } from "@/services/payment.service";

export async function processRefundAction(data: {
  paymentId: string;
  orderId: string;
  amount: number;
  reason: string;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized. Please sign in." };
  }

  try {
    const result = await processTwoStepRefund({
      paymentId: data.paymentId,
      amount: data.amount,
      reason: data.reason,
      actorUserId: session.user.id,
      gatewayCall: async () => ({
        success: true,
        providerRefundId: `gw_ref_${Date.now()}`,
      }),
    });

    revalidatePath("/payments");
    revalidatePath(`/orders/${data.orderId}`);
    revalidatePath("/dashboard");
    return { success: true, refund: result };
  } catch (error) {
    console.error("Error processing refund:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to process refund",
    };
  }
}

export async function getInvoiceDownloadUrlAction(orderId: string, orderNumber: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized. Please sign in." };
  }

  const secret = process.env.AUTH_SECRET || "default_dev_secret_key_32chars_long";
  const url = generateInvoiceUrl(orderId, orderNumber, secret);
  return { success: true, url };
}
