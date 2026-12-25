"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const VISITOR_STORAGE_KEY = "tq_visitor_id";
const SESSION_STORAGE_KEY = "tq_session_id";
const SESSION_TS_KEY = "tq_session_ts";
const SESSION_START_KEY = "tq_session_start";
const SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
const ANALYTICS_ENDPOINT = "/api/storefront/analytics";

function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

function getOrCreateIds(): { visitorId: string; sessionId: string; isNewSession: boolean; startedAt: number } | null {
  if (typeof window === "undefined") return null;
  try {
    let visitorId = window.localStorage.getItem(VISITOR_STORAGE_KEY);
    if (!visitorId) {
      visitorId = generateId("v");
      window.localStorage.setItem(VISITOR_STORAGE_KEY, visitorId);
    }

    const now = Date.now();
    const lastTs = Number(window.sessionStorage.getItem(SESSION_TS_KEY) || "0");
    let sessionId = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    let startedAt = Number(window.sessionStorage.getItem(SESSION_START_KEY) || "0");
    let isNewSession = false;

    if (!sessionId || !lastTs || now - lastTs > SESSION_TIMEOUT_MS) {
      sessionId = generateId("s");
      startedAt = now;
      isNewSession = true;
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, sessionId);
      window.sessionStorage.setItem(SESSION_START_KEY, String(startedAt));
    }

    window.sessionStorage.setItem(SESSION_TS_KEY, String(now));
    return { visitorId, sessionId, isNewSession, startedAt };
  } catch {
    return null;
  }
}

function sendPayload(payload: Record<string, unknown>) {
  const body = JSON.stringify(payload);
  try {
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon(ANALYTICS_ENDPOINT, blob)) {
        return;
      }
    }
  } catch {
    // Fallback to fetch below
  }

  try {
    fetch(ANALYTICS_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Ignore analytics errors
  }
}

export function trackAnalyticsEvent(params: {
  eventType:
    | "PRODUCT_VIEW"
    | "ADD_TO_CART"
    | "BEGIN_CHECKOUT"
    | "PURCHASE"
    | "WISHLIST_ADD"
    | "OUTBOUND_WHATSAPP"
    | "RETURN_GIFT_QUOTE";
  productId?: string;
  productName?: string;
  categorySlug?: string;
  metadata?: Record<string, unknown>;
}) {
  const ids = getOrCreateIds();
  if (!ids) return;
  sendPayload({
    type: "event",
    sessionId: ids.sessionId,
    visitorId: ids.visitorId,
    path: typeof window !== "undefined" ? window.location.pathname : "/",
    ...params,
  });
}

export function AnalyticsTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastTrackedRef = useRef<string>("");

  useEffect(() => {
    if (!pathname) return;
    const qs = searchParams?.toString() || "";
    const fullPath = qs ? `${pathname}?${qs}` : pathname;

    // Avoid duplicate pageview fires on strict-mode double renders
    if (lastTrackedRef.current === fullPath) return;
    lastTrackedRef.current = fullPath;

    const ids = getOrCreateIds();
    if (!ids) return;

    const searchQuery = searchParams?.get("q") || searchParams?.get("search") || null;
    const categorySlug = searchParams?.get("category") || null;

    const payload: Record<string, unknown> = {
      type: "pageview",
      sessionId: ids.sessionId,
      visitorId: ids.visitorId,
      path: pathname,
      pageTitle: typeof document !== "undefined" ? document.title : null,
      referrer: typeof document !== "undefined" && ids.isNewSession ? document.referrer || null : null,
      utmSource: searchParams?.get("utm_source") || null,
      utmMedium: searchParams?.get("utm_medium") || null,
      utmCampaign: searchParams?.get("utm_campaign") || null,
      utmTerm: searchParams?.get("utm_term") || null,
      utmContent: searchParams?.get("utm_content") || null,
      categorySlug,
      searchQuery,
    };

    // Wait a tick so document.title updates after Next.js navigation
    const timer = window.setTimeout(() => {
      payload.pageTitle = document.title;
      sendPayload(payload);
    }, 120);

    return () => window.clearTimeout(timer);
  }, [pathname, searchParams]);

  // Heartbeat for session duration on tab hide / close
  useEffect(() => {
    const sendHeartbeat = () => {
      const ids = getOrCreateIds();
      if (!ids) return;
      const durationSeconds = Math.max(0, Math.round((Date.now() - ids.startedAt) / 1000));
      sendPayload({
        type: "heartbeat",
        sessionId: ids.sessionId,
        durationSeconds,
      });
    };

    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        sendHeartbeat();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pagehide", sendHeartbeat);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pagehide", sendHeartbeat);
    };
  }, []);

  return null;
}
