import crypto from "crypto";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { OrderStatus } from "@prisma/client";

const mockFindMany = vi.fn();
const mockFindUnique = vi.fn();
const mockUpdate = vi.fn();
const mockUpload = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: {
    businessSetting: {
      findMany: (...args: any[]) => mockFindMany(...args),
    },
    order: {
      findUnique: (...args: any[]) => mockFindUnique(...args),
      update: (...args: any[]) => mockUpdate(...args),
    },
  },
}));

vi.mock("@/lib/storage", () => ({
  storage: {
    upload: (...args: any[]) => mockUpload(...args),
  },
}));

import {
  createDelhiveryShipment,
  generateDelhiveryShippingLabel,
  getDelhiveryBaseUrl,
  getDelhiveryTrackingUrl,
  mapDelhiveryStatusToOrderStatus,
  trackDelhiveryShipment,
  verifyDelhiveryWebhookSignature,
} from "@/services/delhivery.service";

describe("Delhivery Shipping Service", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
    mockFindMany.mockResolvedValue([
      { key: "delhivery_enabled", value: "true" },
      { key: "delhivery_env", value: "staging" },
      { key: "delhivery_api_token", value: "test-token-123" },
      { key: "delhivery_pickup_location", value: "Toyque Main Warehouse" },
      { key: "store_name", value: "Toyque" },
      { key: "store_pincode", value: "638111" },
    ]);
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("resolves staging and production base URLs accurately", () => {
    expect(getDelhiveryBaseUrl("staging")).toBe(
      "https://staging-express.delhivery.com"
    );
    expect(getDelhiveryBaseUrl("production")).toBe("https://track.delhivery.com");
    expect(getDelhiveryBaseUrl(undefined)).toBe(
      "https://staging-express.delhivery.com"
    );
  });

  it("builds standard Delhivery tracking URL", () => {
    expect(getDelhiveryTrackingUrl("1422198034521")).toBe(
      "https://www.delhivery.com/track/package/1422198034521"
    );
  });

  it("verifies webhook signature using HMAC-SHA256 or shared token", () => {
    const body = JSON.stringify({ waybill: "123456" });
    const secret = "super-secret";
    const validHmac = crypto
      .createHmac("sha256", secret)
      .update(body)
      .digest("hex");

    expect(verifyDelhiveryWebhookSignature(body, validHmac, secret)).toBe(true);
    expect(verifyDelhiveryWebhookSignature(body, secret, secret)).toBe(true);
    expect(verifyDelhiveryWebhookSignature(body, "wrong-sig", secret)).toBe(false);
    expect(verifyDelhiveryWebhookSignature(body, null, secret)).toBe(false);
    expect(verifyDelhiveryWebhookSignature(body, null, "")).toBe(true);
  });

  it("maps Delhivery statuses to internal OrderStatus", () => {
    expect(mapDelhiveryStatusToOrderStatus("Delivered", "DL")).toBe(
      OrderStatus.DELIVERED
    );
    expect(mapDelhiveryStatusToOrderStatus("In Transit", "UD")).toBe(
      OrderStatus.DISPATCHED
    );
    expect(mapDelhiveryStatusToOrderStatus("Out for Delivery", "UD")).toBe(
      OrderStatus.DISPATCHED
    );
    expect(mapDelhiveryStatusToOrderStatus("RTO Initiated", "RT")).toBe(
      OrderStatus.RETURN_PENDING
    );
    expect(mapDelhiveryStatusToOrderStatus("Cancelled", "")).toBe(
      OrderStatus.CANCELLED
    );
  });

  it("is idempotent when order already has a Delhivery AWB", async () => {
    mockFindUnique.mockResolvedValue({
      id: "ord_1",
      orderNumber: "TQ-ORD-00001",
      courierName: "Delhivery",
      trackingNumber: "1422198034521",
      trackingUrl: "https://www.delhivery.com/track/package/1422198034521",
      shippingLabelUrl: "/api/uploads/shipping-labels/existing.pdf",
      items: [],
      payments: [],
    });

    const fetchMock = vi.fn();
    global.fetch = fetchMock as any;

    const result = await createDelhiveryShipment("ord_1");

    expect(result.success).toBe(true);
    expect(result.alreadyExists).toBe(true);
    expect(result.waybill).toBe("1422198034521");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("creates shipment via CMU API and auto-fetches PDF label", async () => {
    mockFindUnique.mockResolvedValue({
      id: "ord_2",
      orderNumber: "TQ-ORD-00002",
      courierName: null,
      trackingNumber: null,
      trackingUrl: null,
      shippingLabelUrl: null,
      shippingName: "Asha Kumar",
      shippingPhone: "9876543210",
      shippingAddressLine1: "12 MG Road",
      shippingAddressLine2: "Near Park",
      shippingCity: "Chennai",
      shippingState: "Tamil Nadu",
      shippingPincode: "600001",
      totalAmount: 1299,
      amountDue: 1299,
      paymentStatus: "PAID",
      createdAt: new Date("2026-12-22T03:00:00Z"),
      items: [
        {
          quantity: 2,
          variant: {
            sku: "TQ-TOY-01",
            product: {
              name: "Wooden Puzzle",
              hsnCode: "9503",
              netWeightGrams: 250,
              shippingProfile: null,
            },
          },
        },
      ],
      payments: [],
    });

    mockUpdate.mockResolvedValue({});
    mockUpload.mockResolvedValue({
      url: "/api/uploads/shipping-labels/dlv-label.pdf",
      key: "shipping-labels/dlv-label.pdf",
      size: 16,
      mimeType: "application/pdf",
    });

    const fetchMock = vi
      .fn()
      // 1st call: CMU create shipment
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          packages: [{ waybill: "998877665544" }],
        }),
      })
      // 2nd call: packing slip PDF
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({ "content-type": "application/pdf" }),
        arrayBuffer: async () => new Uint8Array([37, 80, 68, 70]).buffer,
      });

    global.fetch = fetchMock as any;

    const result = await createDelhiveryShipment("ord_2");

    expect(result.success).toBe(true);
    expect(result.waybill).toBe("998877665544");
    expect(result.shippingLabelUrl).toBe(
      "/api/uploads/shipping-labels/dlv-label.pdf"
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "ord_2" },
        data: expect.objectContaining({
          courierName: "Delhivery",
          trackingNumber: "998877665544",
        }),
      })
    );
  });

  it("normalizes live Delhivery tracking scans in reverse chronological order", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        ShipmentData: [
          {
            Shipment: {
              AWB: "998877665544",
              ReferenceNo: "TQ-ORD-00002",
              Origin: "Coimbatore",
              Destination: "Chennai",
              ExpectedDeliveryDate: "2026-12-26T00:00:00",
              Status: {
                Status: "In Transit",
                StatusType: "UD",
                StatusLocation: "Salem Hub",
                StatusDateTime: "2026-12-23T10:00:00",
              },
              Scans: [
                {
                  ScanDetail: {
                    Scan: "Manifested",
                    ScanType: "UD",
                    ScannedLocation: "Vellakovil",
                    ScanDateTime: "2026-12-22T09:00:00",
                    Instructions: "Shipment manifested",
                  },
                },
                {
                  ScanDetail: {
                    Scan: "In Transit",
                    ScanType: "UD",
                    ScannedLocation: "Salem Hub",
                    ScanDateTime: "2026-12-23T10:00:00",
                    Instructions: "Departed hub",
                  },
                },
              ],
            },
          },
        ],
      }),
    }) as any;

    const tracking = await trackDelhiveryShipment({ waybill: "998877665544" });

    expect(tracking).not.toBeNull();
    expect(tracking?.currentStatus).toBe("In Transit");
    expect(tracking?.mappedOrderStatus).toBe(OrderStatus.DISPATCHED);
    expect(tracking?.scans).toHaveLength(2);
    expect(tracking?.scans[0].location).toBe("Salem Hub");
    expect(tracking?.scans[1].location).toBe("Vellakovil");
  });

  it("falls back to internal label URL when packing slip JSON lacks pdf link", async () => {
    mockFindUnique.mockResolvedValue({
      id: "ord_3",
      orderNumber: "TQ-ORD-00003",
      trackingNumber: "112233445566",
    });
    mockUpdate.mockResolvedValue({});

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ "content-type": "application/json" }),
      json: async () => ({ packages: [{ wbn: "112233445566" }] }),
    }) as any;

    const res = await generateDelhiveryShippingLabel("ord_3");
    expect(res.success).toBe(true);
    expect(res.shippingLabelUrl).toBe("/orders/ord_3/label");
  });
});
