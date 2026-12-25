import type {
  AnalyticsDeviceType,
  AnalyticsPageType,
  TrafficSourceType,
} from "@prisma/client";

const BOT_REGEX =
  /bot|crawl|spider|slurp|mediapartners|facebookexternalhit|whatsapp|headlesschrome|lighthouse|pagespeed|pingdom|uptimerobot|bingpreview|duckduckbot|yandex|baiduspider|semrush|ahrefs|mj12bot|applebot|twitterbot|linkedinbot|telegrambot|discordbot/i;

const SEARCH_ENGINES: Array<{ name: string; hostPattern: RegExp; queryParam: string }> = [
  { name: "google", hostPattern: /(^|\.)google\./i, queryParam: "q" },
  { name: "bing", hostPattern: /(^|\.)bing\.com$/i, queryParam: "q" },
  { name: "yahoo", hostPattern: /(^|\.)yahoo\./i, queryParam: "p" },
  { name: "duckduckgo", hostPattern: /(^|\.)duckduckgo\.com$/i, queryParam: "q" },
  { name: "brave", hostPattern: /search\.brave\.com$/i, queryParam: "q" },
  { name: "ecosia", hostPattern: /(^|\.)ecosia\.org$/i, queryParam: "q" },
  { name: "yandex", hostPattern: /(^|\.)yandex\./i, queryParam: "text" },
];

const PAID_MEDIUM_REGEX = /^(cpc|ppc|paid|paidsearch|paid_search|sem|shopping|pla)$/i;
const EMAIL_MEDIUM_REGEX = /^(email|newsletter|mail)$/i;
const SOCIAL_HOSTS = [
  "facebook.com",
  "m.facebook.com",
  "l.facebook.com",
  "fb.com",
  "pinterest.com",
  "in.pinterest.com",
  "youtube.com",
  "youtu.be",
  "t.co",
  "x.com",
  "twitter.com",
  "reddit.com",
  "linkedin.com",
];

export function isBotUserAgent(userAgent?: string | null): boolean {
  if (!userAgent) return false;
  return BOT_REGEX.test(userAgent);
}

export function safeParseUrl(raw?: string | null): URL | null {
  if (!raw || typeof raw !== "string") return null;
  try {
    return new URL(raw);
  } catch {
    return null;
  }
}

export function isSameSiteHost(referrerHost?: string | null, appHost?: string | null): boolean {
  if (!referrerHost || !appHost) return false;
  const r = referrerHost.replace(/^www\./i, "").toLowerCase();
  const a = appHost.replace(/^www\./i, "").toLowerCase();
  return r === a;
}

export interface TrafficClassification {
  source: TrafficSourceType;
  referrerHost: string | null;
  searchEngine: string | null;
  searchKeyword: string | null;
}

export function classifyTrafficSource(params: {
  referrer?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmTerm?: string | null;
  appHost?: string | null;
}): TrafficClassification {
  const utmSource = params.utmSource?.trim().toLowerCase() || "";
  const utmMedium = params.utmMedium?.trim().toLowerCase() || "";
  const utmTerm = params.utmTerm?.trim() || null;

  const refUrl = safeParseUrl(params.referrer);
  const rawHost = refUrl?.hostname?.replace(/^www\./i, "").toLowerCase() || null;
  const referrerHost = rawHost && !isSameSiteHost(rawHost, params.appHost) ? rawHost : null;

  let searchEngine: string | null = null;
  let searchKeyword: string | null = utmTerm;

  if (referrerHost && refUrl) {
    for (const engine of SEARCH_ENGINES) {
      if (engine.hostPattern.test(referrerHost)) {
        searchEngine = engine.name;
        const kw = refUrl.searchParams.get(engine.queryParam)?.trim();
        if (kw && !searchKeyword) {
          searchKeyword = kw.slice(0, 160);
        }
        break;
      }
    }
  }

  // Explicit UTM attribution wins when present
  if (utmSource.includes("whatsapp") || utmMedium === "whatsapp") {
    return { source: "WHATSAPP", referrerHost, searchEngine, searchKeyword };
  }
  if (utmSource.includes("instagram") || utmSource === "ig") {
    return { source: "INSTAGRAM", referrerHost, searchEngine, searchKeyword };
  }
  if (EMAIL_MEDIUM_REGEX.test(utmMedium) || utmSource === "email" || utmSource === "newsletter") {
    return { source: "EMAIL", referrerHost, searchEngine, searchKeyword };
  }
  if (PAID_MEDIUM_REGEX.test(utmMedium)) {
    return { source: "PAID_SEARCH", referrerHost, searchEngine: searchEngine || utmSource || null, searchKeyword };
  }
  if (utmSource) {
    const matchedEngine = SEARCH_ENGINES.find((e) => utmSource.includes(e.name));
    if (matchedEngine) {
      return { source: "ORGANIC_SEARCH", referrerHost, searchEngine: matchedEngine.name, searchKeyword };
    }
    if (SOCIAL_HOSTS.some((h) => utmSource.includes(h.split(".")[0]))) {
      return { source: "SOCIAL", referrerHost, searchEngine, searchKeyword };
    }
  }

  // Referrer-based classification
  if (referrerHost) {
    if (referrerHost.includes("instagram.com")) {
      return { source: "INSTAGRAM", referrerHost, searchEngine, searchKeyword };
    }
    if (referrerHost.includes("whatsapp.com") || referrerHost === "wa.me") {
      return { source: "WHATSAPP", referrerHost, searchEngine, searchKeyword };
    }
    if (searchEngine) {
      return { source: "ORGANIC_SEARCH", referrerHost, searchEngine, searchKeyword };
    }
    if (SOCIAL_HOSTS.some((h) => referrerHost === h || referrerHost.endsWith(`.${h}`))) {
      return { source: "SOCIAL", referrerHost, searchEngine, searchKeyword };
    }
    return { source: "REFERRAL", referrerHost, searchEngine, searchKeyword };
  }

  return { source: "DIRECT", referrerHost: null, searchEngine: null, searchKeyword };
}

export interface ParsedUserAgent {
  deviceType: AnalyticsDeviceType;
  browser: string;
  os: string;
}

export function parseUserAgent(userAgent?: string | null): ParsedUserAgent {
  const ua = userAgent || "";

  let deviceType: AnalyticsDeviceType = "DESKTOP";
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) {
    deviceType = "TABLET";
  } else if (/mobile|iphone|ipod|android.*mobile|blackberry|iemobile|opera mini/i.test(ua)) {
    deviceType = "MOBILE";
  } else if (!ua) {
    deviceType = "OTHER";
  }

  let browser = "Other";
  if (/Edg\//i.test(ua)) browser = "Edge";
  else if (/OPR\/|Opera/i.test(ua)) browser = "Opera";
  else if (/SamsungBrowser/i.test(ua)) browser = "Samsung Internet";
  else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = "Chrome";
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = "Safari";
  else if (/Firefox\//i.test(ua)) browser = "Firefox";

  let os = "Other";
  if (/Windows NT/i.test(ua)) os = "Windows";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/iPhone|iPad|iPod/i.test(ua)) os = "iOS";
  else if (/Mac OS X|Macintosh/i.test(ua)) os = "macOS";
  else if (/Linux/i.test(ua)) os = "Linux";

  return { deviceType, browser, os };
}

export function classifyPageType(path: string): AnalyticsPageType {
  const clean = (path.split("?")[0] || "/").replace(/\/+$/, "") || "/";
  if (clean === "/") return "HOME";
  if (clean.startsWith("/product/")) return "PRODUCT";
  if (clean === "/shop") return "SHOP";
  if (clean.startsWith("/collections")) return "COLLECTION";
  if (clean.startsWith("/gift-finder")) return "GIFT_FINDER";
  if (clean.startsWith("/return-gifts") || clean.startsWith("/bulk")) return "RETURN_GIFTS";
  if (clean.startsWith("/cart")) return "CART";
  if (clean.startsWith("/checkout")) return "CHECKOUT";
  if (clean.startsWith("/about")) return "ABOUT";
  if (clean.startsWith("/contact")) return "CONTACT";
  return "OTHER";
}

export function normalizeSearchQuery(raw: string): string {
  return raw.trim().replace(/\s+/g, " ").toLowerCase().slice(0, 120);
}
