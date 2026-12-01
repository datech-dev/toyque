import { describe, it, expect, vi, afterEach } from "vitest";
import crypto from "crypto";
import {
  resolveInstagramGraphEndpoint,
  diagnoseMetaApiError,
} from "@/services/instagram.service";
import { verifyMarketplaceWebhookSignature } from "@/services/marketplace.service";
import { normalizeMeeshoSubOrder } from "@/services/meesho.service";
import { exchangeAmazonLwaToken } from "@/services/amazon.service";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Instagram, Amazon SP-API & Meesho Channel Integrations", () => {
  it("routes IGAA tokens to graph.instagram.com and EAA tokens to graph.facebook.com", () => {
    const igLogin = resolveInstagramGraphEndpoint("IGAAWxyz12345");
    expect(igLogin.tokenMode).toBe("instagram_login");
    expect(igLogin.graphBase).toBe("https://graph.instagram.com/v21.0");

    const fbPage = resolveInstagramGraphEndpoint("EAAPwsImTokenXYZ");
    expect(fbPage.tokenMode).toBe("facebook_page");
    expect(fbPage.graphBase).toBe("https://graph.facebook.com/v21.0");
  });

  it("diagnoses Meta Graph API code 200 (blocked) and code 190 (expired) cleanly", () => {
    const blocked = diagnoseMetaApiError(
      { error: { message: "API access blocked.", code: 200, type: "OAuthException" } },
      400
    );
    expect(blocked.code).toBe(200);
    expect(blocked.requiresReconnect).toBe(true);
    expect(blocked.hint.toLowerCase()).toContain("live mode");

    const expired = diagnoseMetaApiError(
      { error: { message: "Session has expired.", code: 190, type: "OAuthException" } },
      400
    );
    expect(expired.code).toBe(190);
    expect(expired.requiresReconnect).toBe(true);
  });

  it("verifies marketplace webhook HMAC-SHA256 signatures accurately", () => {
    const secret = "whsec_marketplace_987654";
    const body = JSON.stringify({ sub_order_num: "MSH-1001" });
    const digest = crypto.createHmac("sha256", secret).update(body).digest("hex");

    expect(verifyMarketplaceWebhookSignature(body, digest, secret)).toBe(true);
    expect(verifyMarketplaceWebhookSignature(body, `sha256=${digest}`, secret)).toBe(true);
    expect(verifyMarketplaceWebhookSignature(body, "invalid_hex", secret)).toBe(false);
    expect(verifyMarketplaceWebhookSignature(body, null, secret)).toBe(false);
  });

  it("normalizes Meesho sub-order payloads cleanly", () => {
    const normalized = normalizeMeeshoSubOrder({
      sub_order_num: "MSH-554433-1",
      supplier_sku: "RA-CL-11",
      quantity: 2,
      supplier_discounted_price: 99,
      payment_mode: "COD",
      status: "READY_TO_SHIP",
      courier_name: "Delhivery",
      awb_number: "DLV12345678",
      label_url: "https://labels.meesho.com/554433.pdf",
      customer_address: {
        name: "Priya N",
        line1: "12 Anna Nagar",
        city: "Chennai",
        state: "Tamil Nadu",
        pincode: "600040",
      },
    });

    expect(normalized).not.toBeNull();
    expect(normalized?.channel).toBe("MEESHO");
    expect(normalized?.channelOrderId).toBe("MSH-554433-1");
    expect(normalized?.isCod).toBe(true);
    expect(normalized?.status).toBe("PACKED");
    expect(normalized?.trackingNumber).toBe("DLV12345678");
    expect(normalized?.items[0].sku).toBe("RA-CL-11");
    expect(normalized?.items[0].quantity).toBe(2);
  });

  it("exchanges Amazon LWA refresh tokens against OAuth endpoint", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          access_token: "Atza|MockLwaAccessToken",
          expires_in: 3600,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const token = await exchangeAmazonLwaToken(
      {
        enabled: true,
        sellerId: "A2TESTSELLER",
        marketplaceId: "A21TJRUUN4KGV",
        endpoint: "https://sellingpartnerapi-eu.amazon.com",
        clientId: "amzn1.client.test",
        clientSecret: "secret",
        refreshToken: "Atzr|test",
        webhookSecret: "",
      },
      { bypassCache: true }
    );

    expect(token).toBe("Atza|MockLwaAccessToken");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe("https://api.amazon.com/auth/o2/token");
  });
});

