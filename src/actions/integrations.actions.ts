"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { UserRole } from "@prisma/client";
import { verifyInstagramConnection } from "@/services/instagram.service";
import {
  syncAmazonOrders,
  testAmazonConnection,
} from "@/services/amazon.service";
import {
  syncMeeshoOrders,
  testMeeshoConnection,
} from "@/services/meesho.service";
import { testDelhiveryConnection } from "@/services/delhivery.service";
import type { MarketplaceSyncSummary } from "@/services/marketplace.service";

export interface ConnectionTestResponse {
  success: boolean;
  message: string;
  hint?: string;
  errorCode?: number;
}

/**
 * Server-backed live connection test for all 4 configured omnichannel APIs.
 * Keeps secrets strictly server-side and returns exact provider diagnostics.
 */
export async function testChannelConnectionAction(
  channel: "whatsapp" | "instagram" | "amazon" | "meesho" | "delhivery",
  overrideSettings?: Record<string, string>
): Promise<ConnectionTestResponse> {
  const session = await auth();
  const user = session?.user as { id?: string; role?: UserRole } | undefined;
  if (
    !session?.user ||
    (user?.role !== UserRole.OWNER && user?.role !== UserRole.ADMIN)
  ) {
    return {
      success: false,
      message: "Unauthorized. Owner or Admin access required.",
    };
  }

  if (channel === "instagram") {
    const res = await verifyInstagramConnection({
      token: overrideSettings?.instagram_access_token,
      accountId: overrideSettings?.instagram_account_id,
    });
    return {
      success: res.success,
      message: res.message,
      hint: res.hint,
      errorCode: res.errorCode,
    };
  }

  if (channel === "whatsapp") {
    const rows = await prisma.businessSetting.findMany({
      where: {
        key: { in: ["whatsapp_access_token", "whatsapp_phone_number_id"] },
      },
    });
    const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    const token = (
      overrideSettings?.whatsapp_access_token ||
      map.whatsapp_access_token ||
      process.env.WHATSAPP_ACCESS_TOKEN ||
      ""
    ).trim();
    const phoneId = (
      overrideSettings?.whatsapp_phone_number_id ||
      map.whatsapp_phone_number_id ||
      process.env.WHATSAPP_PHONE_NUMBER_ID ||
      ""
    ).trim();

    if (!token || !phoneId) {
      return {
        success: false,
        message: "WhatsApp Phone Number ID or Access Token is missing.",
        hint: "Enter your Meta Cloud API Phone Number ID and System User Token starting with EAA...",
      };
    }

    try {
      const res = await fetch(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(
          phoneId
        )}?fields=id,display_phone_number,verified_name`,
        {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        }
      );
      const data = await res.json();
      if (!res.ok || data.error) {
        return {
          success: false,
          message:
            data?.error?.message || `WhatsApp Cloud API HTTP ${res.status}`,
          errorCode: data?.error?.code,
          hint: "Ensure your System User has whatsapp_business_messaging permission for this Phone Number ID.",
        };
      }
      return {
        success: true,
        message: `Connected to WhatsApp Business (${
          data.verified_name || data.display_phone_number || data.id
        }).`,
      };
    } catch (err: unknown) {
      return {
        success: false,
        message:
          err instanceof Error
            ? `Failed to call WhatsApp Cloud API: ${err.message}`
            : "Network error calling WhatsApp Cloud API.",
      };
    }
  }

  if (channel === "amazon") {
    return testAmazonConnection({
      sellerId: overrideSettings?.amazon_seller_id,
      marketplaceId: overrideSettings?.amazon_marketplace_id,
      endpoint: overrideSettings?.amazon_endpoint,
      clientId: overrideSettings?.amazon_lwa_client_id,
      clientSecret: overrideSettings?.amazon_lwa_client_secret,
      refreshToken: overrideSettings?.amazon_lwa_refresh_token,
    });
  }

  if (channel === "delhivery") {
    return testDelhiveryConnection({
      env:
        overrideSettings?.delhivery_env === "production"
          ? "production"
          : overrideSettings?.delhivery_env === "staging"
            ? "staging"
            : undefined,
      apiToken: overrideSettings?.delhivery_api_token,
      pickupLocation: overrideSettings?.delhivery_pickup_location,
    });
  }

  return testMeeshoConnection({
    supplierId: overrideSettings?.meesho_supplier_id,
    apiBaseUrl: overrideSettings?.meesho_api_base_url,
    apiKey: overrideSettings?.meesho_api_key,
    apiSecret: overrideSettings?.meesho_api_secret,
  });
}

/**
 * Trigger live marketplace order synchronization from Amazon India SP-API or Meesho Supplier API.
 */
export async function syncMarketplaceOrdersAction(
  channel: "amazon" | "meesho"
): Promise<
  | { success: true; summary: MarketplaceSyncSummary }
  | { success: false; error: string }
> {
  const session = await auth();
  const user = session?.user as { id?: string; role?: UserRole } | undefined;
  if (
    !session?.user ||
    (user?.role !== UserRole.OWNER &&
      user?.role !== UserRole.ADMIN &&
      user?.role !== UserRole.STAFF)
  ) {
    return {
      success: false,
      error: "Unauthorized. Staff access required.",
    };
  }

  const res =
    channel === "amazon"
      ? await syncAmazonOrders({ createdAfterDays: 7 })
      : await syncMeeshoOrders({ daysBack: 7 });

  if (res.success) {
    revalidatePath("/orders");
    revalidatePath("/dashboard");
    revalidatePath("/inventory");
  }

  return res;
}

