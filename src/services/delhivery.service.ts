import crypto from "crypto";
import { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { storage } from "@/lib/storage";

const DELHIVERY_STAGING_URL = "https://staging-express.delhivery.com";
const DELHIVERY_PRODUCTION_URL = "https://track.delhivery.com";

export type DelhiveryEnvironment = "staging" | "production";

export interface DelhiveryCredentials {
  enabled: boolean;
  env: DelhiveryEnvironment;
  baseUrl: string;
  apiToken: string;
  pickupLocation: string;
  webhookSecret: string;
  defaultWeightGrams: number;
  defaultLengthCm: number;
  defaultWidthCm: number;
  defaultHeightCm: number;
  sellerName: string;
  sellerAddress: string;
  sellerCity: string;
  sellerState: string;
  sellerPincode: string;
  sellerPhone: string;
}

export interface DelhiveryTrackingScan {
  status: string;
  statusDetail: string;
  statusType: string;
  location: string;
  timestamp: string;
  instructions: string;
}

export interface DelhiveryTrackingResult {
  waybill: string;
  referenceId?: string;
  currentStatus: string;
  statusType: string;
  statusLocation: string;
  statusDateTime: string | null;
  expectedDeliveryDate: string | null;
  origin: string | null;
  destination: string | null;
  scans: DelhiveryTrackingScan[];
  mappedOrderStatus: OrderStatus | null;
}

export interface DelhiveryShipmentResult {
  success: boolean;
  skipped?: boolean;
  alreadyExists?: boolean;
  waybill?: string;
  trackingUrl?: string;
  shippingLabelUrl?: string | null;
  error?: string;
}

export function getDelhiveryBaseUrl(env: string | undefined): string {
  return String(env || "").trim().toLowerCase() === "production"
    ? DELHIVERY_PRODUCTION_URL
    : DELHIVERY_STAGING_URL;
}

export function getDelhiveryTrackingUrl(waybill: string): string {
  return `https://www.delhivery.com/track/package/${encodeURIComponent(waybill.trim())}`;
}

/**
 * Resolve Delhivery API credentials from business_settings with .env fallbacks.
 */
export async function resolveDelhiveryCredentials(
  override?: Partial<DelhiveryCredentials>
): Promise<DelhiveryCredentials> {
  const rows = await prisma.businessSetting.findMany({
    where: {
      key: {
        in: [
          "delhivery_enabled",
          "delhivery_env",
          "delhivery_api_token",
          "delhivery_pickup_location",
          "delhivery_webhook_secret",
          "delhivery_default_weight_grams",
          "delhivery_default_length_cm",
          "delhivery_default_width_cm",
          "delhivery_default_height_cm",
          "store_name",
          "store_address",
          "store_city",
          "store_state",
          "store_pincode",
          "store_phone",
          "phone",
        ],
      },
    },
  });

  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const envRaw =
    override?.env ||
    map.delhivery_env ||
    process.env.DELHIVERY_ENV ||
    "staging";
  const env: DelhiveryEnvironment =
    String(envRaw).trim().toLowerCase() === "production"
      ? "production"
      : "staging";

  const parsePositive = (raw: string | number | undefined, fallback: number) => {
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : fallback;
  };

  return {
    enabled:
      override?.enabled ??
      (map.delhivery_enabled === "true" ||
        process.env.DELHIVERY_ENABLED === "true"),
    env,
    baseUrl: override?.baseUrl || getDelhiveryBaseUrl(env),
    apiToken: (
      override?.apiToken ||
      map.delhivery_api_token ||
      process.env.DELHIVERY_API_TOKEN ||
      ""
    ).trim(),
    pickupLocation: (
      override?.pickupLocation ||
      map.delhivery_pickup_location ||
      process.env.DELHIVERY_PICKUP_LOCATION ||
      ""
    ).trim(),
    webhookSecret: (
      override?.webhookSecret ||
      map.delhivery_webhook_secret ||
      process.env.DELHIVERY_WEBHOOK_SECRET ||
      ""
    ).trim(),
    defaultWeightGrams: parsePositive(
      override?.defaultWeightGrams ??
        map.delhivery_default_weight_grams ??
        process.env.DELHIVERY_DEFAULT_WEIGHT_GRAMS,
      300
    ),
    defaultLengthCm: parsePositive(
      override?.defaultLengthCm ??
        map.delhivery_default_length_cm ??
        process.env.DELHIVERY_DEFAULT_LENGTH_CM,
      15
    ),
    defaultWidthCm: parsePositive(
      override?.defaultWidthCm ??
        map.delhivery_default_width_cm ??
        process.env.DELHIVERY_DEFAULT_WIDTH_CM,
      12
    ),
    defaultHeightCm: parsePositive(
      override?.defaultHeightCm ??
        map.delhivery_default_height_cm ??
        process.env.DELHIVERY_DEFAULT_HEIGHT_CM,
      8
    ),
    sellerName: (override?.sellerName || map.store_name || "Toyque").trim(),
    sellerAddress: (override?.sellerAddress || map.store_address || "").trim(),
    sellerCity: (override?.sellerCity || map.store_city || "").trim(),
    sellerState: (override?.sellerState || map.store_state || "").trim(),
    sellerPincode: (override?.sellerPincode || map.store_pincode || "").trim(),
    sellerPhone: (
      override?.sellerPhone ||
      map.store_phone ||
      map.phone ||
      ""
    ).trim(),
  };
}

/**
 * Constant-time HMAC-SHA256 or shared-secret verification for Delhivery webhooks.
 */
export function verifyDelhiveryWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string
): boolean {
  if (!secret) return true;
  if (!signatureHeader) return false;

  const trimmedSig = signatureHeader.trim();
  // Support direct token match (if Delhivery sends static header token)
  const sigBuf = Buffer.from(trimmedSig, "utf-8");
  const secretBuf = Buffer.from(secret, "utf-8");
  if (
    sigBuf.length === secretBuf.length &&
    crypto.timingSafeEqual(sigBuf, secretBuf)
  ) {
    return true;
  }

  // Support HMAC-SHA256 hex digest
  const expectedHmac = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");
  const expectedBuf = Buffer.from(expectedHmac, "utf-8");
  if (
    sigBuf.length === expectedBuf.length &&
    crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return true;
  }

  return false;
}

/**
 * Map Delhivery shipment status + status type into internal OrderStatus.
 */
export function mapDelhiveryStatusToOrderStatus(
  status: string,
  statusType?: string
): OrderStatus | null {
  const s = (status || "").trim().toLowerCase();
  const t = (statusType || "").trim().toUpperCase();

  if (t === "DL" && s === "delivered") {
    return OrderStatus.DELIVERED;
  }
  if (s.includes("delivered") && !s.includes("undelivered") && !s.includes("rto")) {
    return OrderStatus.DELIVERED;
  }
  if (t === "RT" || s.includes("rto") || s.includes("return")) {
    return OrderStatus.RETURN_PENDING;
  }
  if (
    t === "UD" ||
    s.includes("in transit") ||
    s.includes("dispatched") ||
    s.includes("out for delivery") ||
    s.includes("pending") ||
    s.includes("reached") ||
    s.includes("picked up")
  ) {
    return OrderStatus.DISPATCHED;
  }
  if (s.includes("cancel")) {
    return OrderStatus.CANCELLED;
  }
  return null;
}

/**
 * Test live connectivity against Delhivery API using the pin-code serviceability endpoint.
 */
export async function testDelhiveryConnection(
  override?: Partial<DelhiveryCredentials>
): Promise<{ success: boolean; message: string; hint?: string }> {
  const creds = await resolveDelhiveryCredentials(override);

  if (!creds.apiToken) {
    return {
      success: false,
      message: "Delhivery API Token is missing.",
      hint: "Generate an API Token in Delhivery One → Settings → API Setup and paste it here.",
    };
  }

  try {
    const testPin = creds.sellerPincode || "110001";
    const res = await fetch(
      `${creds.baseUrl}/c/api/pin-codes/json/?filter_codes=${encodeURIComponent(testPin)}`,
      {
        headers: {
          Authorization: `Token ${creds.apiToken}`,
          Accept: "application/json",
        },
        cache: "no-store",
      }
    );

    if (res.status === 401 || res.status === 403) {
      return {
        success: false,
        message: "Delhivery rejected the API Token (HTTP " + res.status + ").",
        hint: `Confirm you selected the right environment (${creds.env}) matching this token.`,
      };
    }

    if (!res.ok) {
      return {
        success: false,
        message: `Delhivery API returned HTTP ${res.status}.`,
        hint: "Verify connectivity to " + creds.baseUrl,
      };
    }

    const pickupNote = creds.pickupLocation
      ? ` Pickup warehouse: "${creds.pickupLocation}".`
      : " Warning: Set your Pickup Warehouse Name before creating shipments.";

    return {
      success: true,
      message: `Connected to Delhivery (${creds.env}).${pickupNote}`,
    };
  } catch (err: unknown) {
    return {
      success: false,
      message:
        err instanceof Error
          ? `Failed to reach Delhivery API: ${err.message}`
          : "Network error reaching Delhivery API.",
    };
  }
}

/**
 * Create a Delhivery shipment via CMU API (POST /api/cmu/create.json),
 * persist the AWB/tracking URL on the order, and automatically generate the shipping label.
 *
 * Idempotent: returns existing AWB details if the order is already manifested with Delhivery.
 */
export async function createDelhiveryShipment(
  orderId: string
): Promise<DelhiveryShipmentResult> {
  const creds = await resolveDelhiveryCredentials();
  if (!creds.enabled || !creds.apiToken) {
    return {
      success: false,
      skipped: true,
      error: "Delhivery integration is not enabled or API token is missing.",
    };
  }

  if (!creds.pickupLocation) {
    return {
      success: false,
      error:
        "Delhivery pickup warehouse name is not configured. Set it in Settings → Integrations.",
    };
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: {
        include: {
          variant: {
            include: {
              product: {
                include: {
                  shippingProfile: true,
                },
              },
            },
          },
        },
      },
      payments: true,
    },
  });

  if (!order) {
    return { success: false, error: `Order ${orderId} not found.` };
  }

  // Idempotency: do not manifest twice if already assigned a Delhivery AWB
  if (
    order.trackingNumber &&
    order.courierName?.toLowerCase().includes("delhivery")
  ) {
    return {
      success: true,
      alreadyExists: true,
      waybill: order.trackingNumber,
      trackingUrl:
        order.trackingUrl || getDelhiveryTrackingUrl(order.trackingNumber),
      shippingLabelUrl: order.shippingLabelUrl,
    };
  }

  const isCod =
    order.paymentStatus === "UNPAID_COD" ||
    order.payments.some((p) => p.provider === "COD" && p.status === "PENDING");
  const totalAmount = Number(order.totalAmount || order.amountDue || 0);
  const totalQty = order.items.reduce((sum, i) => sum + i.quantity, 0) || 1;

  // Compute weight & dimensions from product metadata with safe defaults
  const computedWeightGrams = order.items.reduce((sum, item) => {
    const prodWeight = Number(
      item.variant?.product?.shippingProfile?.actualWeightGrams ??
        item.variant?.product?.netWeightGrams ??
        0
    );
    return sum + (prodWeight > 0 ? prodWeight : creds.defaultWeightGrams) * item.quantity;
  }, 0);

  const firstShipping = order.items.find(
    (i) => i.variant?.product?.shippingProfile
  )?.variant?.product?.shippingProfile;
  const shipmentLengthCm =
    Number(firstShipping?.packageLengthCm) > 0
      ? Number(firstShipping!.packageLengthCm)
      : creds.defaultLengthCm;
  const shipmentWidthCm =
    Number(firstShipping?.packageWidthCm) > 0
      ? Number(firstShipping!.packageWidthCm)
      : creds.defaultWidthCm;
  const shipmentHeightCm =
    Number(firstShipping?.packageHeightCm) > 0
      ? Number(firstShipping!.packageHeightCm)
      : creds.defaultHeightCm;

  const firstHsn =
    order.items.find((i) => i.variant?.product?.hsnCode)?.variant?.product
      ?.hsnCode || "";

  const productsDesc = order.items
    .map(
      (i) =>
        `${i.variant?.product?.name || "Item"} (${i.variant?.sku || ""}) x${i.quantity}`
    )
    .join(", ")
    .slice(0, 200);

  const address = [order.shippingAddressLine1, order.shippingAddressLine2]
    .filter(Boolean)
    .join(", ")
    .slice(0, 250);

  const cmuPayload = {
    shipments: [
      {
        name: order.shippingName,
        add: address,
        pin: order.shippingPincode,
        city: order.shippingCity,
        state: order.shippingState,
        country: "India",
        phone: order.shippingPhone,
        order: order.orderNumber,
        payment_mode: isCod ? "COD" : "Prepaid",
        return_pin: creds.sellerPincode || "",
        return_city: creds.sellerCity || "",
        return_phone: creds.sellerPhone || "",
        return_add: creds.sellerAddress || "",
        return_state: creds.sellerState || "",
        return_country: "India",
        products_desc: productsDesc || "Toyque Retail Order",
        hsn_code: firstHsn,
        cod_amount: isCod ? String(totalAmount) : "0",
        order_date: order.createdAt.toISOString(),
        total_amount: String(totalAmount),
        seller_add: creds.sellerAddress || "",
        seller_name: creds.sellerName,
        seller_inv: order.orderNumber,
        quantity: String(totalQty),
        waybill: "",
        shipment_width: String(shipmentWidthCm),
        shipment_height: String(shipmentHeightCm),
        shipment_length: String(shipmentLengthCm),
        weight: String(Math.max(50, Math.round(computedWeightGrams))),
        seller_gst_tin: "",
        shipping_mode: "Surface",
        address_type: "home",
        pickup_location: creds.pickupLocation,
      },
    ],
    pickup_location: {
      name: creds.pickupLocation,
    },
  };

  const formBody = new URLSearchParams({
    format: "json",
    data: JSON.stringify(cmuPayload),
  });

  const res = await fetch(`${creds.baseUrl}/api/cmu/create.json`, {
    method: "POST",
    headers: {
      Authorization: `Token ${creds.apiToken}`,
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: formBody.toString(),
    cache: "no-store",
  });

  const data = await res.json().catch(() => ({}));
  const pkg = Array.isArray(data?.packages) ? data.packages[0] : null;
  const waybill = pkg?.waybill ? String(pkg.waybill).trim() : "";

  if (!res.ok || !waybill || data?.success === false) {
    const remarks = Array.isArray(pkg?.remarks)
      ? pkg.remarks.join("; ")
      : pkg?.remarks || data?.rmk || data?.error || `HTTP ${res.status}`;
    return {
      success: false,
      error: `Delhivery manifest failed: ${remarks}`,
    };
  }

  const trackingUrl = getDelhiveryTrackingUrl(waybill);

  await prisma.order.update({
    where: { id: order.id },
    data: {
      courierName: "Delhivery",
      trackingNumber: waybill,
      trackingUrl,
    },
  });

  // Automatically fetch & attach the Delhivery shipping label (non-fatal if label endpoint lags)
  let shippingLabelUrl: string | null = null;
  try {
    const labelRes = await generateDelhiveryShippingLabel(order.id, waybill);
    if (labelRes.success && labelRes.shippingLabelUrl) {
      shippingLabelUrl = labelRes.shippingLabelUrl;
    }
  } catch (err) {
    console.warn("[DELHIVERY LABEL AUTO-FETCH WARNING]", err);
  }

  return {
    success: true,
    waybill,
    trackingUrl,
    shippingLabelUrl,
  };
}

/**
 * Fetch and store the Delhivery 4x6 shipping label (packing slip PDF) for an order.
 */
export async function generateDelhiveryShippingLabel(
  orderId: string,
  waybillOverride?: string
): Promise<{ success: boolean; shippingLabelUrl?: string; error?: string }> {
  const creds = await resolveDelhiveryCredentials();
  if (!creds.apiToken) {
    return {
      success: false,
      error: "Delhivery API Token is not configured.",
    };
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, orderNumber: true, trackingNumber: true },
  });

  if (!order) {
    return { success: false, error: `Order ${orderId} not found.` };
  }

  const waybill = (waybillOverride || order.trackingNumber || "").trim();
  if (!waybill) {
    return {
      success: false,
      error: "No Delhivery AWB / waybill found on this order.",
    };
  }

  const url = `${creds.baseUrl}/api/p/packing_slip?wbns=${encodeURIComponent(
    waybill
  )}&pdf=true&pdf_size=4R`;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Token ${creds.apiToken}`,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    return {
      success: false,
      error: `Delhivery packing slip API returned HTTP ${res.status}.`,
    };
  }

  const contentType = res.headers.get("content-type") || "";
  let labelUrl = "";

  if (contentType.includes("application/pdf")) {
    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const uploaded = await storage.upload(
      {
        buffer,
        filename: `delhivery-${order.orderNumber}-${waybill}.pdf`,
        mimeType: "application/pdf",
        size: buffer.length,
      },
      "shipping-labels"
    );
    labelUrl = uploaded.url;
  } else {
    const json = await res.json().catch(() => ({}));
    const pkg = Array.isArray(json?.packages) ? json.packages[0] : null;
    const directPdfUrl =
      pkg?.pdf_download_link ||
      json?.pdf_download_link ||
      pkg?.label_url ||
      "";
    if (directPdfUrl && typeof directPdfUrl === "string") {
      labelUrl = directPdfUrl;
    } else {
      // Fallback to printable internal label page containing AWB barcode
      labelUrl = `/orders/${order.id}/label`;
    }
  }

  await prisma.order.update({
    where: { id: order.id },
    data: { shippingLabelUrl: labelUrl },
  });

  return { success: true, shippingLabelUrl: labelUrl };
}

/**
 * Fetch live tracking details from Delhivery API by waybill or internal order reference.
 */
export async function trackDelhiveryShipment(params: {
  waybill?: string;
  orderNumber?: string;
}): Promise<DelhiveryTrackingResult | null> {
  const creds = await resolveDelhiveryCredentials();
  if (!creds.apiToken) return null;

  const query = params.waybill
    ? `waybill=${encodeURIComponent(params.waybill.trim())}`
    : params.orderNumber
      ? `ref_ids=${encodeURIComponent(params.orderNumber.trim())}`
      : "";

  if (!query) return null;

  const res = await fetch(`${creds.baseUrl}/api/v1/packages/json/?${query}`, {
    method: "GET",
    headers: {
      Authorization: `Token ${creds.apiToken}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!res.ok) return null;

  const data = await res.json().catch(() => null);
  const shipment = data?.ShipmentData?.[0]?.Shipment;
  if (!shipment) return null;

  const rawScans: any[] = Array.isArray(shipment.Scans) ? shipment.Scans : [];
  const scans: DelhiveryTrackingScan[] = rawScans
    .map((entry) => {
      const detail = entry?.ScanDetail || entry || {};
      return {
        status: String(detail.Scan || detail.Status || "").trim(),
        statusDetail: String(
          detail.Instructions || detail.Scan || ""
        ).trim(),
        statusType: String(detail.ScanType || "").trim(),
        location: String(detail.ScannedLocation || "").trim(),
        timestamp: String(detail.ScanDateTime || detail.StatusDateTime || ""),
        instructions: String(detail.Instructions || "").trim(),
      };
    })
    .filter((s) => s.status || s.timestamp)
    .sort((a, b) => {
      const ta = a.timestamp ? new Date(a.timestamp).getTime() : 0;
      const tb = b.timestamp ? new Date(b.timestamp).getTime() : 0;
      return tb - ta;
    });

  const currentStatus = String(shipment?.Status?.Status || "").trim();
  const statusType = String(shipment?.Status?.StatusType || "").trim();

  return {
    waybill: String(shipment.AWB || params.waybill || "").trim(),
    referenceId: shipment.ReferenceNo ? String(shipment.ReferenceNo) : undefined,
    currentStatus,
    statusType,
    statusLocation: String(shipment?.Status?.StatusLocation || "").trim(),
    statusDateTime: shipment?.Status?.StatusDateTime
      ? String(shipment.Status.StatusDateTime)
      : null,
    expectedDeliveryDate: shipment.ExpectedDeliveryDate
      ? String(shipment.ExpectedDeliveryDate)
      : null,
    origin: shipment.Origin ? String(shipment.Origin) : null,
    destination: shipment.Destination ? String(shipment.Destination) : null,
    scans,
    mappedOrderStatus: mapDelhiveryStatusToOrderStatus(
      currentStatus,
      statusType
    ),
  };
}

/**
 * Pull live tracking from Delhivery and synchronize order status/timestamps in DB.
 */
export async function syncDelhiveryTrackingStatus(orderId: string): Promise<{
  success: boolean;
  tracking?: DelhiveryTrackingResult | null;
  statusUpdated?: boolean;
  error?: string;
}> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      orderNumber: true,
      trackingNumber: true,
      status: true,
      dispatchedAt: true,
      deliveredAt: true,
    },
  });

  if (!order) {
    return { success: false, error: `Order ${orderId} not found.` };
  }

  if (!order.trackingNumber) {
    return {
      success: false,
      error: "Order does not have a Delhivery AWB tracking number yet.",
    };
  }

  const tracking = await trackDelhiveryShipment({
    waybill: order.trackingNumber,
    orderNumber: order.orderNumber,
  });

  if (!tracking) {
    return {
      success: false,
      tracking: null,
      error: "No tracking data returned from Delhivery yet.",
    };
  }

  let statusUpdated = false;
  const updateData: {
    status?: OrderStatus;
    dispatchedAt?: Date;
    deliveredAt?: Date;
  } = {};

  if (
    tracking.mappedOrderStatus === OrderStatus.DELIVERED &&
    order.status !== OrderStatus.DELIVERED
  ) {
    updateData.status = OrderStatus.DELIVERED;
    updateData.deliveredAt = tracking.statusDateTime
      ? new Date(tracking.statusDateTime)
      : new Date();
    if (!order.dispatchedAt) {
      updateData.dispatchedAt = new Date();
    }
    statusUpdated = true;
  } else if (
    tracking.mappedOrderStatus === OrderStatus.DISPATCHED &&
    order.status !== OrderStatus.DISPATCHED &&
    order.status !== OrderStatus.DELIVERED &&
    order.status !== OrderStatus.RETURN_PENDING &&
    order.status !== OrderStatus.RETURNED
  ) {
    updateData.status = OrderStatus.DISPATCHED;
    if (!order.dispatchedAt) {
      updateData.dispatchedAt = new Date();
    }
    statusUpdated = true;
  } else if (
    tracking.mappedOrderStatus === OrderStatus.RETURN_PENDING &&
    order.status !== OrderStatus.RETURN_PENDING &&
    order.status !== OrderStatus.RETURNED
  ) {
    updateData.status = OrderStatus.RETURN_PENDING;
    statusUpdated = true;
  }

  if (statusUpdated) {
    await prisma.order.update({
      where: { id: order.id },
      data: updateData,
    });
  }

  return { success: true, tracking, statusUpdated };
}
