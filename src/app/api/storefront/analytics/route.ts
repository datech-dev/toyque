import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  classifyPageType,
  classifyTrafficSource,
  isBotUserAgent,
  normalizeSearchQuery,
  parseUserAgent,
} from "@/lib/analytics";
import { checkPersistentRateLimit, getClientIp } from "@/lib/rate-limiter";

export const dynamic = "force-dynamic";

const analyticsPayloadSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("pageview"),
    sessionId: z.string().min(8).max(128),
    visitorId: z.string().min(8).max(128),
    path: z.string().min(1).max(500),
    pageTitle: z.string().max(240).optional().nullable(),
    referrer: z.string().max(1000).optional().nullable(),
    utmSource: z.string().max(120).optional().nullable(),
    utmMedium: z.string().max(120).optional().nullable(),
    utmCampaign: z.string().max(160).optional().nullable(),
    utmTerm: z.string().max(160).optional().nullable(),
    utmContent: z.string().max(160).optional().nullable(),
    productId: z.string().max(120).optional().nullable(),
    productName: z.string().max(200).optional().nullable(),
    categorySlug: z.string().max(120).optional().nullable(),
    searchQuery: z.string().max(160).optional().nullable(),
  }),
  z.object({
    type: z.literal("heartbeat"),
    sessionId: z.string().min(8).max(128),
    durationSeconds: z.number().int().min(0).max(86400),
  }),
  z.object({
    type: z.literal("event"),
    sessionId: z.string().min(8).max(128),
    visitorId: z.string().min(8).max(128),
    eventType: z.enum([
      "PRODUCT_VIEW",
      "ADD_TO_CART",
      "BEGIN_CHECKOUT",
      "PURCHASE",
      "WISHLIST_ADD",
      "OUTBOUND_WHATSAPP",
      "RETURN_GIFT_QUOTE",
    ]),
    path: z.string().max(500).optional().nullable(),
    productId: z.string().max(120).optional().nullable(),
    productName: z.string().max(200).optional().nullable(),
    categorySlug: z.string().max(120).optional().nullable(),
    metadata: z.record(z.string(), z.unknown()).optional(),
  }),
  z.object({
    type: z.literal("search"),
    sessionId: z.string().min(8).max(128).optional().nullable(),
    visitorId: z.string().min(8).max(128).optional().nullable(),
    query: z.string().min(2).max(160),
    source: z.enum(["OVERLAY", "SHOP_PAGE", "REFERRER_ORGANIC", "UTM_TERM"]).default("SHOP_PAGE"),
    resultsCount: z.number().int().min(0).max(100000).optional().nullable(),
    clickedProductId: z.string().max(120).optional().nullable(),
  }),
]);

export async function POST(request: NextRequest) {
  try {
    const userAgent = request.headers.get("user-agent") || "";
    if (isBotUserAgent(userAgent)) {
      return NextResponse.json({ ok: true, ignored: "bot" });
    }

    const ip = getClientIp(request.headers);
    const rate = await checkPersistentRateLimit(`analytics:${ip}`, 180, 60);
    if (!rate.allowed) {
      return NextResponse.json({ ok: false, error: "Rate limited" }, { status: 429 });
    }

    const body = await request.json().catch(() => null);
    const parsed = analyticsPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Invalid payload" }, { status: 400 });
    }

    const payload = parsed.data;
    const now = new Date();

    if (payload.type === "heartbeat") {
      await prisma.visitorSession.updateMany({
        where: { sessionId: payload.sessionId },
        data: {
          durationSeconds: payload.durationSeconds,
          lastSeenAt: now,
        },
      });
      return NextResponse.json({ ok: true });
    }

    if (payload.type === "search") {
      const normalized = normalizeSearchQuery(payload.query);
      if (normalized.length < 2) {
        return NextResponse.json({ ok: true, ignored: "short_query" });
      }
      await prisma.searchQueryLog.create({
        data: {
          sessionId: payload.sessionId || null,
          visitorId: payload.visitorId || null,
          query: normalized,
          rawQuery: payload.query.trim().slice(0, 160),
          source: payload.source,
          resultsCount: payload.resultsCount ?? null,
          clickedProductId: payload.clickedProductId || null,
        },
      });
      if (payload.sessionId) {
        await prisma.visitorSession.updateMany({
          where: { sessionId: payload.sessionId },
          data: { hasSearched: true, lastSeenAt: now },
        });
      }
      return NextResponse.json({ ok: true });
    }

    if (payload.type === "event") {
      const existingSession = await prisma.visitorSession.findUnique({
        where: { sessionId: payload.sessionId },
        select: { id: true },
      });

      if (existingSession) {
        await prisma.$transaction([
          prisma.analyticsEvent.create({
            data: {
              sessionId: payload.sessionId,
              visitorId: payload.visitorId,
              eventType: payload.eventType,
              path: payload.path || null,
              productId: payload.productId || null,
              productName: payload.productName || null,
              categorySlug: payload.categorySlug || null,
              metadata: (payload.metadata as object) || undefined,
            },
          }),
          prisma.visitorSession.update({
            where: { sessionId: payload.sessionId },
            data: {
              lastSeenAt: now,
              isBounce: false,
              ...(payload.eventType === "PRODUCT_VIEW" ? { hasViewedProduct: true } : {}),
              ...(payload.eventType === "ADD_TO_CART" ? { hasAddedToCart: true } : {}),
              ...(payload.eventType === "PURCHASE" ? { hasPurchased: true } : {}),
            },
          }),
        ]);
      }
      return NextResponse.json({ ok: true });
    }

    // payload.type === "pageview"
    const appHost = request.headers.get("host");
    const pageType = classifyPageType(payload.path);
    const cleanSearch = payload.searchQuery ? normalizeSearchQuery(payload.searchQuery) : null;

    // Derive product slug/id from /product/<slug-or-id> if not explicitly sent
    let derivedProductId = payload.productId || null;
    if (!derivedProductId && pageType === "PRODUCT") {
      const match = payload.path.split("?")[0].match(/^\/product\/([^/?#]+)/);
      if (match?.[1]) {
        derivedProductId = decodeURIComponent(match[1]).slice(0, 120);
      }
    }

    const existing = await prisma.visitorSession.findUnique({
      where: { sessionId: payload.sessionId },
      select: { id: true, pageCount: true },
    });

    if (!existing) {
      const classification = classifyTrafficSource({
        referrer: payload.referrer,
        utmSource: payload.utmSource,
        utmMedium: payload.utmMedium,
        utmTerm: payload.utmTerm,
        appHost,
      });
      const ua = parseUserAgent(userAgent);
      const country =
        request.headers.get("x-vercel-ip-country") ||
        request.headers.get("cf-ipcountry") ||
        null;
      const region = request.headers.get("x-vercel-ip-country-region") || null;
      const rawCity = request.headers.get("x-vercel-ip-city") || null;
      const city = rawCity ? decodeURIComponent(rawCity) : null;

      await prisma.$transaction(async (tx) => {
        await tx.visitorSession.create({
          data: {
            sessionId: payload.sessionId,
            visitorId: payload.visitorId,
            landingPath: payload.path,
            referrer: payload.referrer || null,
            referrerHost: classification.referrerHost,
            source: classification.source,
            searchEngine: classification.searchEngine,
            searchKeyword: classification.searchKeyword,
            utmSource: payload.utmSource || null,
            utmMedium: payload.utmMedium || null,
            utmCampaign: payload.utmCampaign || null,
            utmTerm: payload.utmTerm || null,
            utmContent: payload.utmContent || null,
            deviceType: ua.deviceType,
            browser: ua.browser,
            os: ua.os,
            country,
            region,
            city,
            pageCount: 1,
            isBounce: true,
            hasSearched: Boolean(cleanSearch && cleanSearch.length >= 2),
            hasViewedProduct: pageType === "PRODUCT",
          },
        });

        await tx.pageViewEvent.create({
          data: {
            sessionId: payload.sessionId,
            visitorId: payload.visitorId,
            path: payload.path,
            pageTitle: payload.pageTitle || null,
            pageType,
            productId: derivedProductId,
            productName: payload.productName || null,
            categorySlug: payload.categorySlug || null,
            searchQuery: cleanSearch,
            referrer: payload.referrer || null,
          },
        });

        // Log organic referrer keyword or utm_term if present
        if (classification.searchKeyword && classification.searchKeyword.length >= 2) {
          await tx.searchQueryLog.create({
            data: {
              sessionId: payload.sessionId,
              visitorId: payload.visitorId,
              query: normalizeSearchQuery(classification.searchKeyword),
              rawQuery: classification.searchKeyword,
              source: payload.utmTerm ? "UTM_TERM" : "REFERRER_ORGANIC",
            },
          });
        }

        if (cleanSearch && cleanSearch.length >= 2) {
          await tx.searchQueryLog.create({
            data: {
              sessionId: payload.sessionId,
              visitorId: payload.visitorId,
              query: cleanSearch,
              rawQuery: payload.searchQuery!.trim().slice(0, 160),
              source: "SHOP_PAGE",
            },
          });
        }
      });
    } else {
      await prisma.$transaction(async (tx) => {
        await tx.visitorSession.update({
          where: { sessionId: payload.sessionId },
          data: {
            pageCount: { increment: 1 },
            isBounce: false,
            lastSeenAt: now,
            ...(cleanSearch && cleanSearch.length >= 2 ? { hasSearched: true } : {}),
            ...(pageType === "PRODUCT" ? { hasViewedProduct: true } : {}),
          },
        });

        await tx.pageViewEvent.create({
          data: {
            sessionId: payload.sessionId,
            visitorId: payload.visitorId,
            path: payload.path,
            pageTitle: payload.pageTitle || null,
            pageType,
            productId: derivedProductId,
            productName: payload.productName || null,
            categorySlug: payload.categorySlug || null,
            searchQuery: cleanSearch,
            referrer: payload.referrer || null,
          },
        });

        if (cleanSearch && cleanSearch.length >= 2) {
          await tx.searchQueryLog.create({
            data: {
              sessionId: payload.sessionId,
              visitorId: payload.visitorId,
              query: cleanSearch,
              rawQuery: payload.searchQuery!.trim().slice(0, 160),
              source: "SHOP_PAGE",
            },
          });
        }
      });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Analytics ingestion error:", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
