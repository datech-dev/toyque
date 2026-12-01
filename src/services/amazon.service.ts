import { prisma } from "@/lib/prisma";
import {
  ingestMarketplaceOrders,
  MarketplaceSyncSummary,
  NormalizedMarketplaceOrder,
} from "./marketplace.service";

const AMAZON_LWA_TOKEN_URL = "https://api.amazon.com/auth/o2/token";
const DEFAULT_INDIA_MARKETPLACE_ID = "A21TJRUUN4KGV";
const DEFAULT_EU_ENDPOINT = "https://sellingpartnerapi-eu.amazon.com";

export interface AmazonSpCredentials {
  enabled: boolean;
  sellerId: string;
  marketplaceId: string;
  endpoint: string;
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  webhookSecret: string;
}

const tokenCache = new Map<
  string,
  { accessToken: string; expiresAtMs: number }
>();

/**
 * Resolve Amazon India Selling Partner API (SP-API) credentials from DB or .env.
 */
export async function resolveAmazonCredentials(
  override?: Partial<AmazonSpCredentials>
): Promise<AmazonSpCredentials> {
  const rows = await prisma.businessSetting.findMany({
    where: {
      key: {
        in: [
          "amazon_enabled",
          "amazon_seller_id",
          "amazon_marketplace_id",
          "amazon_endpoint",
          "amazon_lwa_client_id",
          "amazon_lwa_client_secret",
          "amazon_lwa_refresh_token",
          "amazon_webhook_secret",
        ],
      },
    },
  });
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));

  return {
    enabled:
      override?.enabled ??
      (map.amazon_enabled === "true" ||
        process.env.AMAZON_ENABLED === "true"),
    sellerId: (
      override?.sellerId ||
      map.amazon_seller_id ||
      process.env.AMAZON_SELLER_ID ||
      ""
    ).trim(),
    marketplaceId: (
      override?.marketplaceId ||
      map.amazon_marketplace_id ||
      process.env.AMAZON_MARKETPLACE_ID ||
      DEFAULT_INDIA_MARKETPLACE_ID
    ).trim(),
    endpoint: (
      override?.endpoint ||
      map.amazon_endpoint ||
      process.env.AMAZON_SP_API_ENDPOINT ||
      DEFAULT_EU_ENDPOINT
    )
      .trim()
      .replace(/\/+$/, ""),
    clientId: (
      override?.clientId ||
      map.amazon_lwa_client_id ||
      process.env.AMAZON_LWA_CLIENT_ID ||
      ""
    ).trim(),
    clientSecret: (
      override?.clientSecret ||
      map.amazon_lwa_client_secret ||
      process.env.AMAZON_LWA_CLIENT_SECRET ||
      ""
    ).trim(),
    refreshToken: (
      override?.refreshToken ||
      map.amazon_lwa_refresh_token ||
      process.env.AMAZON_LWA_REFRESH_TOKEN ||
      ""
    ).trim(),
    webhookSecret: (
      override?.webhookSecret ||
      map.amazon_webhook_secret ||
      process.env.AMAZON_WEBHOOK_SECRET ||
      ""
    ).trim(),
  };
}

/**
 * Exchange Login with Amazon (LWA) Refresh Token for a short-lived SP-API access token.
 */
export async function exchangeAmazonLwaToken(
  creds: AmazonSpCredentials,
  options: { bypassCache?: boolean } = {}
): Promise<string> {
  if (!creds.clientId || !creds.clientSecret || !creds.refreshToken) {
    throw new Error(
      "Missing Amazon SP-API LWA credentials (Client ID, Client Secret, or Refresh Token)."
    );
  }

  const cacheKey = `${creds.clientId}:${creds.sellerId}`;
  const cached = tokenCache.get(cacheKey);
  if (!options.bypassCache && cached && cached.expiresAtMs > Date.now() + 60_000) {
    return cached.accessToken;
  }

  const formBody = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: creds.refreshToken,
    client_id: creds.clientId,
    client_secret: creds.clientSecret,
  });

  const res = await fetch(AMAZON_LWA_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: formBody.toString(),
    cache: "no-store",
  });

  const data = await res.json();
  if (!res.ok || !data.access_token) {
    const errDesc =
      data.error_description || data.error || `LWA OAuth HTTP ${res.status}`;
    throw new Error(`Amazon LWA token exchange failed: ${errDesc}`);
  }

  const expiresInSec = Number(data.expires_in || 3600);
  tokenCache.set(cacheKey, {
    accessToken: data.access_token,
    expiresAtMs: Date.now() + expiresInSec * 1000,
  });

  return data.access_token;
}

/**
 * Test live connection to Amazon India SP-API via /sellers/v1/marketplaceParticipations.
 */
export async function testAmazonConnection(
  override?: Partial<AmazonSpCredentials>
): Promise<{
  success: boolean;
  message: string;
  hint?: string;
  marketplaces?: string[];
}> {
  const creds = await resolveAmazonCredentials(override);

  if (!creds.clientId || !creds.clientSecret || !creds.refreshToken) {
    return {
      success: false,
      message: "Amazon SP-API LWA credentials are incomplete.",
      hint: "Enter your LWA Client ID, LWA Client Secret, Refresh Token, and Seller ID from Amazon Seller Central → Apps & Services → Develop Apps.",
    };
  }

  try {
    const accessToken = await exchangeAmazonLwaToken(creds, {
      bypassCache: true,
    });

    const res = await fetch(
      `${creds.endpoint}/sellers/v1/marketplaceParticipations`,
      {
        headers: {
          "x-amz-access-token": accessToken,
          Accept: "application/json",
        },
        cache: "no-store",
      }
    );

    const data = await res.json();
    if (!res.ok || data.errors) {
      const msg =
        data?.errors?.[0]?.message || `Amazon SP-API returned HTTP ${res.status}`;
      return {
        success: false,
        message: msg,
        hint: "Verify your Seller Central SP-API app has Orders & Product Listing roles authorized and EU region endpoint selected for Amazon.in.",
      };
    }

    const participations = Array.isArray(data.payload) ? data.payload : [];
    const marketplaceIds = participations
      .map((p: any) => p?.marketplace?.id)
      .filter(Boolean);
    const hasIndia = marketplaceIds.includes(creds.marketplaceId);

    return {
      success: true,
      message: hasIndia
        ? `Connected to Amazon SP-API (${creds.marketplaceId} / Amazon.in verified).`
        : `LWA token verified (${marketplaceIds.length} marketplace(s) found).`,
      marketplaces: marketplaceIds,
    };
  } catch (err: unknown) {
    return {
      success: false,
      message:
        err instanceof Error ? err.message : "Failed to connect to Amazon SP-API.",
      hint: "Check your LWA Client ID/Secret, Refresh Token, and EU endpoint connectivity.",
    };
  }
}

/**
 * Pull recent Amazon India orders via SP-API /orders/v0/orders and ingest idempotently.
 */
export async function syncAmazonOrders(options: {
  createdAfterDays?: number;
} = {}): Promise<
  | { success: true; summary: MarketplaceSyncSummary }
  | { success: false; error: string }
> {
  const creds = await resolveAmazonCredentials();

  if (!creds.clientId || !creds.clientSecret || !creds.refreshToken) {
    return {
      success: false,
      error:
        "Amazon SP-API credentials are not configured. Set them in Settings → Channel & Marketplace Integrations.",
    };
  }

  try {
    const accessToken = await exchangeAmazonLwaToken(creds);
    const days = options.createdAfterDays ?? 7;
    const createdAfter = new Date(
      Date.now() - days * 24 * 60 * 60 * 1000
    ).toISOString();

    const ordersUrl = `${creds.endpoint}/orders/v0/orders?MarketplaceIds=${encodeURIComponent(
      creds.marketplaceId
    )}&CreatedAfter=${encodeURIComponent(createdAfter)}&OrderStatuses=Unshipped,PartiallyShipped,Shipped`;

    const ordersRes = await fetch(ordersUrl, {
      headers: {
        "x-amz-access-token": accessToken,
        Accept: "application/json",
      },
      cache: "no-store",
    });

    const ordersJson = await ordersRes.json();
    if (!ordersRes.ok || ordersJson.errors) {
      const msg =
        ordersJson?.errors?.[0]?.message ||
        `Amazon Orders API HTTP ${ordersRes.status}`;
      return { success: false, error: msg };
    }

    const rawOrders: any[] = ordersJson?.payload?.Orders || [];
    const normalizedOrders: NormalizedMarketplaceOrder[] = [];

    for (const amzOrder of rawOrders) {
      const orderId = amzOrder.AmazonOrderId;
      if (!orderId) continue;

      // Fetch order line items for each Amazon order
      const itemsRes = await fetch(
        `${creds.endpoint}/orders/v0/orders/${encodeURIComponent(orderId)}/orderItems`,
        {
          headers: {
            "x-amz-access-token": accessToken,
            Accept: "application/json",
          },
          cache: "no-store",
        }
      );

      if (!itemsRes.ok) continue;
      const itemsJson = await itemsRes.json();
      const rawItems: any[] = itemsJson?.payload?.OrderItems || [];
      if (rawItems.length === 0) continue;

      const addr = amzOrder.ShippingAddress || {};
      const buyerName =
        amzOrder.BuyerInfo?.BuyerName ||
        addr.Name ||
        "Amazon India Customer";
      const isCod = amzOrder.PaymentMethod === "COD";

      let shippingTotal = 0;
      let discountTotal = 0;
      const mappedItems = rawItems.map((it) => {
        const qty = Number(it.QuantityOrdered || 1);
        const lineTotal = Number(it.ItemPrice?.Amount || 0);
        const shipAmt = Number(it.ShippingPrice?.Amount || 0);
        const promoAmt = Number(it.PromotionDiscount?.Amount || 0);
        shippingTotal += shipAmt;
        discountTotal += promoAmt;
        return {
          sku: String(it.SellerSKU || "").trim(),
          quantity: qty,
          unitPrice: qty > 0 && lineTotal > 0 ? lineTotal / qty : undefined,
          externalLineId: it.OrderItemId,
        };
      });

      const mappedStatus =
        amzOrder.OrderStatus === "Shipped"
          ? "DISPATCHED"
          : amzOrder.OrderStatus === "Canceled"
          ? "CANCELLED"
          : "CONFIRMED";

      normalizedOrders.push({
        channel: "AMAZON_INDIA",
        channelOrderId: orderId,
        orderDate: amzOrder.PurchaseDate,
        isCod,
        status: mappedStatus,
        customerName: buyerName,
        customerPhone: addr.Phone || undefined,
        customerEmail: amzOrder.BuyerInfo?.BuyerEmail || undefined,
        shippingAddress: {
          line1: addr.AddressLine1 || "Amazon Verified Address",
          line2: addr.AddressLine2 || undefined,
          city: addr.City || "India",
          state: addr.StateOrRegion || "India",
          pincode: addr.PostalCode || "000000",
        },
        shippingAmount: shippingTotal,
        discountAmount: discountTotal,
        items: mappedItems,
      });
    }

    const summary = await ingestMarketplaceOrders(
      "AMAZON_INDIA",
      normalizedOrders
    );

    await prisma.businessSetting.upsert({
      where: { key: "amazon_last_sync_at" },
      update: { value: summary.syncedAt, group: "marketplace" },
      create: {
        key: "amazon_last_sync_at",
        value: summary.syncedAt,
        group: "marketplace",
      },
    });

    return { success: true, summary };
  } catch (err: unknown) {
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "Amazon order sync failed.",
    };
  }
}

/**
 * Push updated sellable inventory count to Amazon Listings Items API when configured.
 */
export async function pushAmazonInventory(
  sku: string,
  availableQuantity: number
): Promise<{ success: boolean; error?: string }> {
  const creds = await resolveAmazonCredentials();
  if (
    !creds.enabled ||
    !creds.sellerId ||
    !creds.clientId ||
    !creds.clientSecret ||
    !creds.refreshToken
  ) {
    return { success: false, error: "Amazon inventory push skipped (not enabled/configured)." };
  }

  try {
    const accessToken = await exchangeAmazonLwaToken(creds);
    const url = `${creds.endpoint}/listings/2021-08-01/items/${encodeURIComponent(
      creds.sellerId
    )}/${encodeURIComponent(sku)}?marketplaceIds=${encodeURIComponent(
      creds.marketplaceId
    )}`;

    const res = await fetch(url, {
      method: "PATCH",
      headers: {
        "x-amz-access-token": accessToken,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        productType: "PRODUCT",
        patches: [
          {
            op: "replace",
            path: "/attributes/fulfillment_availability",
            value: [
              {
                fulfillment_channel_code: "DEFAULT",
                quantity: Math.max(0, availableQuantity),
              },
            ],
          },
        ],
      }),
      cache: "no-store",
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return {
        success: false,
        error: err?.errors?.[0]?.message || `Amazon PATCH HTTP ${res.status}`,
      };
    }

    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Amazon inventory push failed",
    };
  }
}

/**
 * Confirm MFN shipment & tracking number back to Amazon SP-API.
 */
export async function pushAmazonShipmentTracking(input: {
  amazonOrderId: string;
  carrierName: string;
  trackingNumber: string;
  items: { orderItemId: string; quantity: number }[];
}): Promise<{ success: boolean; error?: string }> {
  const creds = await resolveAmazonCredentials();
  if (
    !creds.enabled ||
    !creds.clientId ||
    !creds.clientSecret ||
    !creds.refreshToken
  ) {
    return { success: false, error: "Amazon tracking push skipped (not enabled/configured)." };
  }

  try {
    const accessToken = await exchangeAmazonLwaToken(creds);
    const url = `${creds.endpoint}/orders/v0/orders/${encodeURIComponent(
      input.amazonOrderId
    )}/shipmentConfirmation`;

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "x-amz-access-token": accessToken,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        marketplaceId: creds.marketplaceId,
        packageDetail: {
          packageReferenceId: "1",
          carrierCode: input.carrierName,
          trackingNumber: input.trackingNumber,
          shipDate: new Date().toISOString(),
          orderItems: input.items.map((it) => ({
            orderItemId: it.orderItemId,
            quantity: it.quantity,
          })),
        },
      }),
      cache: "no-store",
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return {
        success: false,
        error: err?.errors?.[0]?.message || `Amazon shipment confirm HTTP ${res.status}`,
      };
    }

    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Amazon tracking push failed",
    };
  }
}

