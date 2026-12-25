import { prisma } from "@/lib/prisma";
import { subDays, format, startOfDay } from "date-fns";

export type AnalyticsRangeKey = "7d" | "14d" | "30d" | "90d";

const RANGE_DAYS: Record<AnalyticsRangeKey, number> = {
  "7d": 7,
  "14d": 14,
  "30d": 30,
  "90d": 90,
};

export function parseAnalyticsRange(raw?: string): { key: AnalyticsRangeKey; days: number } {
  if (raw === "7d" || raw === "14d" || raw === "30d" || raw === "90d") {
    return { key: raw, days: RANGE_DAYS[raw] };
  }
  return { key: "30d", days: 30 };
}

export interface AnalyticsOverviewData {
  range: AnalyticsRangeKey;
  days: number;
  tableReady: boolean;
  summary: {
    uniqueVisitors: number;
    totalSessions: number;
    totalPageViews: number;
    avgSessionSeconds: number;
    bounceRate: number;
    totalSearches: number;
    zeroResultSearches: number;
    productViews: number;
    addToCarts: number;
    returnGiftQuotes: number;
    organicSharePercent: number;
  };
  dailyTrend: Array<{
    date: string;
    label: string;
    visitors: number;
    sessions: number;
    pageViews: number;
  }>;
  trafficSources: Array<{
    source: string;
    label: string;
    sessions: number;
    visitors: number;
    share: number;
  }>;
  topPages: Array<{
    path: string;
    pageType: string;
    views: number;
    uniqueVisitors: number;
  }>;
  topLandingPages: Array<{
    path: string;
    sessions: number;
    bounceRate: number;
  }>;
  topProducts: Array<{
    productId: string;
    productName: string;
    views: number;
    uniqueVisitors: number;
    addToCarts: number;
  }>;
  acquisitionKeywords: Array<{
    keyword: string;
    source: string;
    count: number;
  }>;
  onsiteSearches: Array<{
    query: string;
    count: number;
    avgResults: number | null;
    zeroResultCount: number;
  }>;
  zeroResultQueries: Array<{
    query: string;
    count: number;
    lastSearchedAt: string;
  }>;
  devices: Array<{
    name: string;
    sessions: number;
    share: number;
  }>;
  browsers: Array<{
    name: string;
    sessions: number;
  }>;
  recentSessions: Array<{
    sessionId: string;
    landingPath: string;
    source: string;
    searchEngine: string | null;
    searchKeyword: string | null;
    referrerHost: string | null;
    deviceType: string;
    browser: string | null;
    os: string | null;
    location: string;
    pageCount: number;
    durationSeconds: number;
    hasSearched: boolean;
    hasAddedToCart: boolean;
    startedAt: string;
  }>;
  seoHealth: {
    totalActiveProducts: number;
    missingDescription: number;
    missingShortDescription: number;
    missingImages: number;
    missingAgeGroup: number;
    missingMaterial: number;
    totalCategories: number;
    scorePercent: number;
    ga4Configured: boolean;
    gscConfigured: boolean;
    bingConfigured: boolean;
    appUrl: string;
  };
}

const SOURCE_LABELS: Record<string, string> = {
  ORGANIC_SEARCH: "Organic Search",
  PAID_SEARCH: "Paid Search (Ads)",
  INSTAGRAM: "Instagram",
  WHATSAPP: "WhatsApp",
  SOCIAL: "Social Media",
  EMAIL: "Email / Newsletter",
  REFERRAL: "Referrals",
  DIRECT: "Direct",
};

export async function getSeoHealthAudit() {
  const [
    totalActiveProducts,
    missingDescription,
    missingShortDescription,
    missingImages,
    missingAgeGroup,
    missingMaterial,
    totalCategories,
  ] = await Promise.all([
    prisma.product.count({ where: { isActive: true } }),
    prisma.product.count({
      where: { isActive: true, OR: [{ description: null }, { description: "" }] },
    }),
    prisma.product.count({
      where: { isActive: true, OR: [{ shortDescription: null }, { shortDescription: "" }] },
    }),
    prisma.product.count({
      where: { isActive: true, images: { none: {} } },
    }),
    prisma.product.count({
      where: { isActive: true, OR: [{ targetAgeGroup: null }, { targetAgeGroup: "" }] },
    }),
    prisma.product.count({
      where: { isActive: true, OR: [{ material: null }, { material: "" }] },
    }),
    prisma.productCategory.count({ where: { isActive: true } }),
  ]);

  let scorePercent = 100;
  if (totalActiveProducts > 0) {
    const penalties =
      (missingDescription / totalActiveProducts) * 35 +
      (missingImages / totalActiveProducts) * 30 +
      (missingAgeGroup / totalActiveProducts) * 20 +
      (missingMaterial / totalActiveProducts) * 15;
    scorePercent = Math.max(0, Math.round(100 - penalties));
  }

  return {
    totalActiveProducts,
    missingDescription,
    missingShortDescription,
    missingImages,
    missingAgeGroup,
    missingMaterial,
    totalCategories,
    scorePercent,
    ga4Configured: true,
    gscConfigured: Boolean(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION),
    bingConfigured: Boolean(process.env.NEXT_PUBLIC_BING_VERIFICATION),
    appUrl: process.env.NEXT_PUBLIC_APP_URL || "https://toyque.com",
  };
}

export async function getVisitorAnalyticsOverview(
  rawRange?: string
): Promise<AnalyticsOverviewData> {
  const { key: range, days } = parseAnalyticsRange(rawRange);
  const startDate = startOfDay(subDays(new Date(), days - 1));
  const seoHealth = await getSeoHealthAudit().catch(() => ({
    totalActiveProducts: 0,
    missingDescription: 0,
    missingShortDescription: 0,
    missingImages: 0,
    missingAgeGroup: 0,
    missingMaterial: 0,
    totalCategories: 0,
    scorePercent: 0,
    ga4Configured: Boolean(process.env.NEXT_PUBLIC_GA_ID),
    gscConfigured: Boolean(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION),
    bingConfigured: Boolean(process.env.NEXT_PUBLIC_BING_VERIFICATION),
    appUrl: process.env.NEXT_PUBLIC_APP_URL || "https://toyque.com",
  }));

  try {
    const [sessions, pageViews, searches, events] = await Promise.all([
      prisma.visitorSession.findMany({
        where: { startedAt: { gte: startDate } },
        orderBy: { startedAt: "desc" },
        take: 10000,
      }),
      prisma.pageViewEvent.findMany({
        where: { createdAt: { gte: startDate } },
        select: {
          path: true,
          pageType: true,
          visitorId: true,
          productId: true,
          productName: true,
          createdAt: true,
        },
        take: 25000,
      }),
      prisma.searchQueryLog.findMany({
        where: { createdAt: { gte: startDate } },
        orderBy: { createdAt: "desc" },
        take: 10000,
      }),
      prisma.analyticsEvent.findMany({
        where: { createdAt: { gte: startDate } },
        select: {
          eventType: true,
          productId: true,
          productName: true,
        },
        take: 10000,
      }),
    ]);

    const visitorSet = new Set(sessions.map((s) => s.visitorId));
    const totalSessions = sessions.length;
    const uniqueVisitors = visitorSet.size;
    const totalPageViews = pageViews.length;
    const bouncedSessions = sessions.filter((s) => s.isBounce).length;
    const bounceRate = totalSessions > 0 ? Math.round((bouncedSessions / totalSessions) * 100) : 0;
    const avgSessionSeconds =
      totalSessions > 0
        ? Math.round(sessions.reduce((sum, s) => sum + s.durationSeconds, 0) / totalSessions)
        : 0;
    const organicSessions = sessions.filter((s) => s.source === "ORGANIC_SEARCH").length;
    const organicSharePercent =
      totalSessions > 0 ? Math.round((organicSessions / totalSessions) * 100) : 0;

    // Build daily buckets
    const bucketMap = new Map<
      string,
      { visitors: Set<string>; sessions: number; pageViews: number; label: string }
    >();
    for (let i = days - 1; i >= 0; i--) {
      const d = subDays(new Date(), i);
      const dateKey = format(d, "yyyy-MM-dd");
      bucketMap.set(dateKey, {
        visitors: new Set(),
        sessions: 0,
        pageViews: 0,
        label: format(d, days <= 14 ? "dd MMM" : "MMM d"),
      });
    }

    for (const s of sessions) {
      const key = format(s.startedAt, "yyyy-MM-dd");
      const b = bucketMap.get(key);
      if (b) {
        b.sessions += 1;
        b.visitors.add(s.visitorId);
      }
    }
    for (const pv of pageViews) {
      const key = format(pv.createdAt, "yyyy-MM-dd");
      const b = bucketMap.get(key);
      if (b) {
        b.pageViews += 1;
      }
    }

    const dailyTrend = Array.from(bucketMap.entries()).map(([date, v]) => ({
      date,
      label: v.label,
      visitors: v.visitors.size,
      sessions: v.sessions,
      pageViews: v.pageViews,
    }));

    // Traffic Sources
    const sourceMap = new Map<string, { sessions: number; visitors: Set<string> }>();
    for (const s of sessions) {
      const cur = sourceMap.get(s.source) || { sessions: 0, visitors: new Set() };
      cur.sessions += 1;
      cur.visitors.add(s.visitorId);
      sourceMap.set(s.source, cur);
    }
    const trafficSources = Array.from(sourceMap.entries())
      .map(([source, v]) => ({
        source,
        label: SOURCE_LABELS[source] || source,
        sessions: v.sessions,
        visitors: v.visitors.size,
        share: totalSessions > 0 ? Math.round((v.sessions / totalSessions) * 100) : 0,
      }))
      .sort((a, b) => b.sessions - a.sessions);

    // Top Pages
    const pageMap = new Map<
      string,
      { pageType: string; views: number; visitors: Set<string> }
    >();
    for (const pv of pageViews) {
      const cur = pageMap.get(pv.path) || {
        pageType: pv.pageType,
        views: 0,
        visitors: new Set(),
      };
      cur.views += 1;
      cur.visitors.add(pv.visitorId);
      pageMap.set(pv.path, cur);
    }
    const topPages = Array.from(pageMap.entries())
      .map(([path, v]) => ({
        path,
        pageType: v.pageType,
        views: v.views,
        uniqueVisitors: v.visitors.size,
      }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 15);

    // Top Landing Pages
    const landingMap = new Map<string, { sessions: number; bounces: number }>();
    for (const s of sessions) {
      const cur = landingMap.get(s.landingPath) || { sessions: 0, bounces: 0 };
      cur.sessions += 1;
      if (s.isBounce) cur.bounces += 1;
      landingMap.set(s.landingPath, cur);
    }
    const topLandingPages = Array.from(landingMap.entries())
      .map(([path, v]) => ({
        path,
        sessions: v.sessions,
        bounceRate: v.sessions > 0 ? Math.round((v.bounces / v.sessions) * 100) : 0,
      }))
      .sort((a, b) => b.sessions - a.sessions)
      .slice(0, 10);

    // Top Viewed Products
    const prodMap = new Map<
      string,
      { productName: string; views: number; visitors: Set<string>; addToCarts: number }
    >();
    for (const pv of pageViews) {
      if (pv.pageType !== "PRODUCT" && !pv.productId) continue;
      const pid = pv.productId || pv.path.replace(/^\/product\//, "");
      if (!pid) continue;
      const cur = prodMap.get(pid) || {
        productName: pv.productName || pid,
        views: 0,
        visitors: new Set(),
        addToCarts: 0,
      };
      if (pv.productName && cur.productName === pid) {
        cur.productName = pv.productName;
      }
      cur.views += 1;
      cur.visitors.add(pv.visitorId);
      prodMap.set(pid, cur);
    }
    let addToCartsTotal = 0;
    let returnGiftQuotes = 0;
    for (const ev of events) {
      if (ev.eventType === "ADD_TO_CART") {
        addToCartsTotal += 1;
        if (ev.productId) {
          const cur = prodMap.get(ev.productId) || {
            productName: ev.productName || ev.productId,
            views: 0,
            visitors: new Set(),
            addToCarts: 0,
          };
          cur.addToCarts += 1;
          prodMap.set(ev.productId, cur);
        }
      }
      if (ev.eventType === "RETURN_GIFT_QUOTE") {
        returnGiftQuotes += 1;
      }
    }

    const topProducts = Array.from(prodMap.entries())
      .map(([productId, v]) => ({
        productId,
        productName: v.productName,
        views: v.views,
        uniqueVisitors: v.visitors.size,
        addToCarts: v.addToCarts,
      }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 12);

    // Search Keywords (Acquisition vs Onsite)
    const acqMap = new Map<string, { source: string; count: number }>();
    const onsiteMap = new Map<
      string,
      { count: number; totalResults: number; withResults: number; zeroCount: number; lastAt: Date }
    >();
    let zeroResultSearchesTotal = 0;

    for (const q of searches) {
      if (q.source === "REFERRER_ORGANIC" || q.source === "UTM_TERM") {
        const key = `${q.query}__${q.source}`;
        const cur = acqMap.get(key) || { source: q.source, count: 0 };
        cur.count += 1;
        acqMap.set(key, cur);
      } else {
        const cur = onsiteMap.get(q.query) || {
          count: 0,
          totalResults: 0,
          withResults: 0,
          zeroCount: 0,
          lastAt: q.createdAt,
        };
        cur.count += 1;
        if (typeof q.resultsCount === "number") {
          cur.totalResults += q.resultsCount;
          cur.withResults += 1;
          if (q.resultsCount === 0) {
            cur.zeroCount += 1;
            zeroResultSearchesTotal += 1;
          }
        }
        if (q.createdAt > cur.lastAt) cur.lastAt = q.createdAt;
        onsiteMap.set(q.query, cur);
      }
    }

    const acquisitionKeywords = Array.from(acqMap.entries())
      .map(([key, v]) => ({
        keyword: key.split("__")[0],
        source: v.source === "UTM_TERM" ? "Paid / Campaign" : "Organic Search",
        count: v.count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 15);

    const onsiteSearches = Array.from(onsiteMap.entries())
      .map(([query, v]) => ({
        query,
        count: v.count,
        avgResults: v.withResults > 0 ? Math.round(v.totalResults / v.withResults) : null,
        zeroResultCount: v.zeroCount,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 20);

    const zeroResultQueries = Array.from(onsiteMap.entries())
      .filter(([, v]) => v.zeroCount > 0)
      .map(([query, v]) => ({
        query,
        count: v.zeroCount,
        lastSearchedAt: v.lastAt.toISOString(),
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 12);

    // Devices & Browsers
    const deviceMap = new Map<string, number>();
    const browserMap = new Map<string, number>();
    for (const s of sessions) {
      deviceMap.set(s.deviceType, (deviceMap.get(s.deviceType) || 0) + 1);
      const br = s.browser || "Other";
      browserMap.set(br, (browserMap.get(br) || 0) + 1);
    }

    const devices = Array.from(deviceMap.entries())
      .map(([name, count]) => ({
        name: name.charAt(0) + name.slice(1).toLowerCase(),
        sessions: count,
        share: totalSessions > 0 ? Math.round((count / totalSessions) * 100) : 0,
      }))
      .sort((a, b) => b.sessions - a.sessions);

    const browsers = Array.from(browserMap.entries())
      .map(([name, count]) => ({ name, sessions: count }))
      .sort((a, b) => b.sessions - a.sessions)
      .slice(0, 6);

    const recentSessions = sessions.slice(0, 25).map((s) => ({
      sessionId: s.sessionId,
      landingPath: s.landingPath,
      source: SOURCE_LABELS[s.source] || s.source,
      searchEngine: s.searchEngine,
      searchKeyword: s.searchKeyword,
      referrerHost: s.referrerHost,
      deviceType: s.deviceType,
      browser: s.browser,
      os: s.os,
      location: [s.city, s.region, s.country].filter(Boolean).join(", ") || "India / Unknown",
      pageCount: s.pageCount,
      durationSeconds: s.durationSeconds,
      hasSearched: s.hasSearched,
      hasAddedToCart: s.hasAddedToCart,
      startedAt: s.startedAt.toISOString(),
    }));

    return {
      range,
      days,
      tableReady: true,
      summary: {
        uniqueVisitors,
        totalSessions,
        totalPageViews,
        avgSessionSeconds,
        bounceRate,
        totalSearches: searches.length,
        zeroResultSearches: zeroResultSearchesTotal,
        productViews: pageViews.filter((p) => p.pageType === "PRODUCT").length,
        addToCarts: addToCartsTotal,
        returnGiftQuotes,
        organicSharePercent,
      },
      dailyTrend,
      trafficSources,
      topPages,
      topLandingPages,
      topProducts,
      acquisitionKeywords,
      onsiteSearches,
      zeroResultQueries,
      devices,
      browsers,
      recentSessions,
      seoHealth,
    };
  } catch (error) {
    console.warn("Visitor analytics tables not yet migrated or unreachable:", error);
    return {
      range,
      days,
      tableReady: false,
      summary: {
        uniqueVisitors: 0,
        totalSessions: 0,
        totalPageViews: 0,
        avgSessionSeconds: 0,
        bounceRate: 0,
        totalSearches: 0,
        zeroResultSearches: 0,
        productViews: 0,
        addToCarts: 0,
        returnGiftQuotes: 0,
        organicSharePercent: 0,
      },
      dailyTrend: [],
      trafficSources: [],
      topPages: [],
      topLandingPages: [],
      topProducts: [],
      acquisitionKeywords: [],
      onsiteSearches: [],
      zeroResultQueries: [],
      devices: [],
      browsers: [],
      recentSessions: [],
      seoHealth,
    };
  }
}
