import { describe, it, expect } from "vitest";
import {
  classifyPageType,
  classifyTrafficSource,
  isBotUserAgent,
  normalizeSearchQuery,
  parseUserAgent,
} from "@/lib/analytics";
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildWebSiteSchema,
  getAbsoluteUrl,
  safeJsonLdString,
} from "@/lib/seo";

describe("Visitor Analytics Helpers", () => {
  it("detects common search engine and crawler bots", () => {
    expect(isBotUserAgent("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)")).toBe(true);
    expect(isBotUserAgent("bingbot/2.0")).toBe(true);
    expect(isBotUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15")).toBe(false);
  });

  it("classifies organic search, Instagram, WhatsApp, paid, and direct traffic", () => {
    const google = classifyTrafficSource({
      referrer: "https://www.google.co.in/search?q=wooden+toys+india",
      appHost: "toyque.com",
    });
    expect(google.source).toBe("ORGANIC_SEARCH");
    expect(google.searchEngine).toBe("google");
    expect(google.searchKeyword).toBe("wooden toys india");

    const ig = classifyTrafficSource({
      referrer: "https://l.instagram.com/",
      appHost: "toyque.com",
    });
    expect(ig.source).toBe("INSTAGRAM");

    const wa = classifyTrafficSource({
      utmSource: "whatsapp",
      utmMedium: "social",
      appHost: "toyque.com",
    });
    expect(wa.source).toBe("WHATSAPP");

    const paid = classifyTrafficSource({
      utmSource: "google",
      utmMedium: "cpc",
      utmTerm: "birthday return gifts",
      appHost: "toyque.com",
    });
    expect(paid.source).toBe("PAID_SEARCH");
    expect(paid.searchKeyword).toBe("birthday return gifts");

    const direct = classifyTrafficSource({
      referrer: null,
      appHost: "toyque.com",
    });
    expect(direct.source).toBe("DIRECT");
  });

  it("ignores same-site referrers as direct", () => {
    const internal = classifyTrafficSource({
      referrer: "https://www.toyque.com/shop",
      appHost: "toyque.com",
    });
    expect(internal.source).toBe("DIRECT");
    expect(internal.referrerHost).toBeNull();
  });

  it("parses mobile and desktop user agents accurately", () => {
    const android = parseUserAgent(
      "Mozilla/5.0 (Linux; Android 13; SM-G991B) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36"
    );
    expect(android.deviceType).toBe("MOBILE");
    expect(android.browser).toBe("Chrome");
    expect(android.os).toBe("Android");

    const desktop = parseUserAgent(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36"
    );
    expect(desktop.deviceType).toBe("DESKTOP");
    expect(desktop.os).toBe("Windows");
  });

  it("classifies storefront page types and normalizes queries", () => {
    expect(classifyPageType("/")).toBe("HOME");
    expect(classifyPageType("/shop")).toBe("SHOP");
    expect(classifyPageType("/product/wooden-stacking-tower")).toBe("PRODUCT");
    expect(classifyPageType("/gift-finder")).toBe("GIFT_FINDER");
    expect(classifyPageType("/return-gifts")).toBe("RETURN_GIFTS");
    expect(normalizeSearchQuery("  Wooden   Toys!! ")).toBe("wooden toys!!");
  });
});

describe("SEO Structured Data Helpers", () => {
  it("escapes < characters in JSON-LD output", () => {
    const raw = safeJsonLdString({ name: "</script><script>alert(1)</script>" });
    expect(raw).not.toContain("<");
    expect(raw).toContain("\\u003c");
  });

  it("builds valid WebSite SearchAction, BreadcrumbList, and FAQPage schemas", () => {
    const website = buildWebSiteSchema();
    expect(website["@type"]).toBe("WebSite");
    expect(website.potentialAction.target.urlTemplate).toContain("/shop?q={search_term_string}");

    const breadcrumb = buildBreadcrumbSchema([
      { name: "Home", url: "/" },
      { name: "Shop", url: "/shop" },
    ]);
    expect(breadcrumb["@type"]).toBe("BreadcrumbList");
    expect(breadcrumb.itemListElement).toHaveLength(2);
    expect(breadcrumb.itemListElement[0].item).toBe(getAbsoluteUrl("/"));

    const faq = buildFaqSchema([{ question: "Safe?", answer: "Yes" }]);
    expect(faq["@type"]).toBe("FAQPage");
    expect(faq.mainEntity).toHaveLength(1);
  });
});
