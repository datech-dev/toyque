"use server";

import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { getInstagramAccountMetrics, InstagramSyncResult } from "@/services/instagram.service";

/**
 * Server action to manually refresh live Instagram metrics from Meta Graph API
 */
export async function refreshInstagramMetricsAction(): Promise<InstagramSyncResult> {
  const session = await auth();
  if (!session?.user) {
    return {
      isConnected: false,
      status: "ERROR",
      error: "Unauthorized",
    };
  }

  const result = await getInstagramAccountMetrics({ forceFresh: true });
  revalidatePath("/dashboard");
  return result;
}

