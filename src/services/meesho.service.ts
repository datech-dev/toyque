import { prisma } from "@/lib/prisma";
import {
  ingestMarketplaceOrders,
  MarketplaceSyncSummary,
  NormalizedMarketplaceOrder,
} from "./marketplace.service";

const DEFAULT_MEESHO_BASE_URL = "https://api.meeshosupply.com";

export interface MeeshoCredentials {
  enabled: boolean;
  supplierId: string;
  apiBaseUrl: string;
  apiKey: string;
  apiSecret: string;
  webhookSecret: string;
}

/**
 * Resolve Meesho Supplier Partner API credentials from DB or .env.
 */
export async function resolveMeeshoCredentials(
  override?: Partial<MeeshoCredentials>
): Promise<MeeshoCredentials> {
  const rows = await prisma.businessSetting.findMany({
    where: {
      key: {
        in: [
          "meesho_enabled",
          "meesho_supplier_id",
          "meesho_api_base_url",
          "meesho_api_key",
          "meesho_api_secret",
          "meesho_webhook_secret",
        ],
      },
    },
  });
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));

  return {
    enabled:
      override?.enabled ??
      (map.meesho_enabled === "true" ||
        process.env.MEESHO_ENABLED === "true"),
    supplierId: (
      override?.supplierId ||
      map.meesho_supplier_id ||
      process.env.MEESHO_SUPPLIER_ID ||
      ""
    ).trim(),
    apiBaseUrl: (
      override?.apiBaseUrl ||
      map.meesho_api_base_url ||
      process.env.MEESHO_API_BASE_URL ||
      DEFAULT_MEESHO_BASE_URL
    )
      .trim()
      .replace(/\/+$/, ""),
    apiKey: (
      override?.apiKey ||
      map.meesho_api_key ||
      process.env.MEESHO_API_KEY ||
      ""
    ).trim(),
    apiSecret: (
      override?.apiSecret ||
      map.meesho_api_secret ||
      process.env.MEESHO_API_SECRET ||
      ""
    ).trim(),
    webhookSecret: (
      override?.webhookSecret ||
      map.meesho_webhook_secret ||
      process.env.MEESHO_WEBHOOK_SECRET ||
      ""
    ).trim(),
  };
}

function buildMeeshoHeaders(creds: MeeshoCredentials): Record<string, string> {
  return {
    "Content-Type": "application/json",
    Accept: "application/json",
    "x-api-key": creds.apiKey,
    "x-supplier-id": creds.supplierId,
    Authorization: `Bearer ${creds.apiSecret}`,
  };
}

/**
 * Test live connection against Meesho Supplier API.
 */
export async function testMeeshoConnection(
  override?: Partial<MeeshoCredentials>
): Promise<{
  success: boolean;
  message: string;
  hint?: string;
}> {
  const creds = await resolveMeeshoCredentials(override);

  if (!creds.supplierId || !creds.apiKey || !creds.apiSecret) {
    return {
      success: false,
      message: "Meesho Supplier API credentials are incomplete.",
      hint: "Enter your Meesho Supplier ID, Partner API Key, and API Secret / Token from your Meesho Supplier Partner Portal.",
    };
  }

  try {
    const res = await fetch(`${creds.apiBaseUrl}/v1/orders?limit=1`, {
      headers: buildMeeshoHeaders(creds),
      cache: "no-store",
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg =
        data?.message || data?.error || `Meesho API returned HTTP ${res.status}`;
      return {
        success: false,
        message: msg,
        hint:
          res.status === 401 || res.status === 403
            ? "Meesho rejected your API key/secret or supplier ID. Re-verify your Partner API credentials."
            : "Verify your Meesho Supplier API Base URL (production vs sandbox) and partner allowlist.",
      };
    }

    return {
      success: true,
      message: `Connected to Meesho Supplier API for Supplier ${creds.supplierId}.`,
    };
  } catch (err: unknown) {
    return {
      success: false,
      message:
        err instanceof Error
          ? `Failed to reach Meesho API (${err.message})`
          : "Network error reaching Meesho API.",
      hint: "Verify the Meesho API Base URL and ensure your account is onboarded for Meesho Partner API access.",
    };
  }
}

/**
 * Normalize Meesho raw sub-order JSON object into Ruha Aura's canonical order contract.
 */
export function normalizeMeeshoSubOrder(
  raw: any
): NormalizedMarketplaceOrder | null {
  const subOrderId = String(
    raw?.sub_order_num || raw?.subOrderId || raw?.order_id || ""
  ).trim();
  if (!subOrderId) return null;

  const rawItems: any[] = Array.isArray(raw?.items)
    ? raw.items
    : raw?.sku || raw?.supplier_sku
    ? [raw]
    : [];

  const items = rawItems
    .map((it) => ({
      sku: String(it.supplier_sku || it.sku || "").trim(),
      quantity: Number(it.quantity || 1),
      unitPrice:
        it.supplier_discounted_price !== undefined
          ? Number(it.supplier_discounted_price)
          : it.selling_price !== undefined
          ? Number(it.selling_price)
          : undefined,
      externalLineId: String(it.line_id || it.order_item_id || subOrderId),
    }))
    .filter((i) => Boolean(i.sku));

  if (items.length === 0) return null;

  const addr = raw?.shipping_address || raw?.customer_address || {};
  const rawStatus = String(raw?.status || "").toUpperCase();
  const status = rawStatus.includes("CANCEL")
    ? "CANCELLED"
    : rawStatus.includes("PACK") || rawStatus.includes("READY")
    ? "PACKED"
    : rawStatus.includes("DISPATCH") || rawStatus.includes("SHIPPED")
    ? "DISPATCHED"
    : "CONFIRMED";

  return {
    channel: "MEESHO",
    channelOrderId: subOrderId,
    orderDate: raw?.order_date || raw?.created_at,
    isCod:
      String(raw?.payment_mode || raw?.payment_type || "").toUpperCase() ===
      "COD",
    status,
    customerName:
      raw?.customer_name || addr?.name || "Meesho Customer",
    customerPhone: raw?.customer_phone || addr?.phone || undefined,
    shippingAddress: {
      line1: addr?.line1 || addr?.address_line_1 || "Meesho Customer Address",
      line2: addr?.line2 || addr?.address_line_2 || undefined,
      city: addr?.city || "India",
      state: addr?.state || "India",
      pincode: String(addr?.pincode || addr?.postal_code || "000000"),
    },
    courierName: raw?.courier_name || raw?.courier_partner || undefined,
    trackingNumber: raw?.awb_number || raw?.tracking_number || undefined,
    shippingLabelUrl: raw?.label_url || raw?.shipping_label_url || undefined,
    shippingAmount: Number(raw?.shipping_charges || 0),
    discountAmount: Number(raw?.discount_amount || 0),
    items,
  };
}

/**
 * Pull recent Meesho orders via Supplier Partner API and ingest idempotently.
 */
export async function syncMeeshoOrders(options: {
  daysBack?: number;
} = {}): Promise<
  | { success: true; summary: MarketplaceSyncSummary }
  | { success: false; error: string }
> {
  const creds = await resolveMeeshoCredentials();

  if (!creds.supplierId || !creds.apiKey || !creds.apiSecret) {
    return {
      success: false,
      error:
        "Meesho Supplier API credentials are not configured. Set them in Settings → Channel & Marketplace Integrations.",
    };
  }

  try {
    const days = options.daysBack ?? 7;
    const since = new Date(
      Date.now() - days * 24 * 60 * 60 * 1000
    ).toISOString();

    const res = await fetch(
      `${creds.apiBaseUrl}/v1/orders?created_after=${encodeURIComponent(since)}&limit=100`,
      {
        headers: buildMeeshoHeaders(creds),
        cache: "no-store",
      }
    );

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        success: false,
        error: json?.message || json?.error || `Meesho API HTTP ${res.status}`,
      };
    }

    const rawList: any[] = Array.isArray(json?.orders)
      ? json.orders
      : Array.isArray(json?.data)
      ? json.data
      : [];

    const normalizedOrders = rawList
      .map(normalizeMeeshoSubOrder)
      .filter((o): o is NormalizedMarketplaceOrder => o !== null);

    const summary = await ingestMarketplaceOrders("MEESHO", normalizedOrders);

    await prisma.businessSetting.upsert({
      where: { key: "meesho_last_sync_at" },
      update: { value: summary.syncedAt, group: "marketplace" },
      create: {
        key: "meesho_last_sync_at",
        value: summary.syncedAt,
        group: "marketplace",
      },
    });

    return { success: true, summary };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Meesho order sync failed.",
    };
  }
}

/**
 * Push updated sellable inventory count to Meesho Supplier API.
 */
export async function pushMeeshoInventory(
  sku: string,
  availableQuantity: number
): Promise<{ success: boolean; error?: string }> {
  const creds = await resolveMeeshoCredentials();
  if (!creds.enabled || !creds.supplierId || !creds.apiKey || !creds.apiSecret) {
    return { success: false, error: "Meesho inventory push skipped (not enabled/configured)." };
  }

  try {
    const res = await fetch(`${creds.apiBaseUrl}/v1/inventory/update`, {
      method: "POST",
      headers: buildMeeshoHeaders(creds),
      body: JSON.stringify({
        supplier_id: creds.supplierId,
        updates: [
          {
            supplier_sku: sku,
            inventory: Math.max(0, availableQuantity),
          },
        ],
      }),
      cache: "no-store",
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return {
        success: false,
        error: err?.message || `Meesho inventory HTTP ${res.status}`,
      };
    }

    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Meesho inventory push failed",
    };
  }
}

/**
 * Push dispatch & courier AWB confirmation back to Meesho Supplier API.
 */
export async function pushMeeshoDispatch(input: {
  subOrderId: string;
  courierName: string;
  trackingNumber: string;
}): Promise<{ success: boolean; error?: string }> {
  const creds = await resolveMeeshoCredentials();
  if (!creds.enabled || !creds.supplierId || !creds.apiKey || !creds.apiSecret) {
    return { success: false, error: "Meesho dispatch push skipped (not enabled/configured)." };
  }

  try {
    const res = await fetch(`${creds.apiBaseUrl}/v1/orders/dispatch`, {
      method: "POST",
      headers: buildMeeshoHeaders(creds),
      body: JSON.stringify({
        sub_order_num: input.subOrderId,
        courier_name: input.courierName,
        awb_number: input.trackingNumber,
      }),
      cache: "no-store",
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return {
        success: false,
        error: err?.message || `Meesho dispatch HTTP ${res.status}`,
      };
    }

    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Meesho dispatch push failed",
    };
  }
}
