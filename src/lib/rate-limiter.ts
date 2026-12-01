/**
 * Shared Persistent Rate Limiter — Ruha Aura
 * Guards against brute-force attacks and abuse.
 */

interface RateLimitRecord {
  count: number;
  resetAt: number;
}

const store = new Map<string, RateLimitRecord>();

// Clean up expired records every 5 minutes to prevent memory leaks
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    for (const [key, record] of store.entries()) {
      if (record.resetAt <= now) {
        store.delete(key);
      }
    }
  }, 5 * 60 * 1000).unref?.();
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
}

/**
 * Check rate limit for a given key within a sliding/fixed window.
 *
 * @param key Unique identifier (e.g. `login:${ip}:${email}`, `tracking:${ip}`)
 * @param limit Maximum allowed attempts within window
 * @param windowSeconds Window duration in seconds
 */
export function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): RateLimitResult {
  const now = Date.now();
  const existing = store.get(key);

  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowSeconds * 1000;
    store.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      remaining: limit - 1,
      resetAt: new Date(resetAt),
    };
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: new Date(existing.resetAt),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: limit - existing.count,
    resetAt: new Date(existing.resetAt),
  };
}

/**
 * Reset a rate limit key (e.g., on successful staff authentication)
 */
export function resetRateLimit(key: string): void {
  store.delete(key);
}

// Preset rate limiters according to SECURITY.md
export const RateLimits = {
  STAFF_LOGIN: { limit: 5, windowSeconds: 15 * 60 }, // 5 attempts per 15 mins
  CHECKOUT_INTENT: { limit: 10, windowSeconds: 60 }, // 10 intents per min
  ORDER_TRACKING: { limit: 15, windowSeconds: 60 }, // 15 lookups per min
  DOCUMENT_UPLOAD: { limit: 10, windowSeconds: 60 * 60 }, // 10 uploads per hour
};

