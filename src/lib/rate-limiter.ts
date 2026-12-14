import { prisma } from "@/lib/prisma";

/**
 * Shared Persistent Rate Limiter — Toyque
 * Guards against brute-force attacks and abuse across instances using PostgreSQL,
 * with an in-memory fallback for unit tests and offline environments.
 */

interface RateLimitRecord {
  count: number;
  resetAt: number;
}

const store = new Map<string, RateLimitRecord>();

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
 * Synchronous in-memory rate limit check (used for unit tests and local fallback).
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
 * Shared persistent PostgreSQL-backed rate limiter for API routes and auth.
 */
export async function checkPersistentRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const now = new Date();
  const nextReset = new Date(now.getTime() + windowSeconds * 1000);

  try {
    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.rateLimitEntry.findUnique({ where: { key } });

      if (!existing || existing.resetAt <= now) {
        const updated = await tx.rateLimitEntry.upsert({
          where: { key },
          update: { count: 1, resetAt: nextReset },
          create: { key, count: 1, resetAt: nextReset },
        });
        return {
          allowed: true,
          remaining: Math.max(0, limit - 1),
          resetAt: updated.resetAt,
        };
      }

      if (existing.count >= limit) {
        return {
          allowed: false,
          remaining: 0,
          resetAt: existing.resetAt,
        };
      }

      const updated = await tx.rateLimitEntry.update({
        where: { key },
        data: { count: { increment: 1 } },
      });

      return {
        allowed: true,
        remaining: Math.max(0, limit - updated.count),
        resetAt: updated.resetAt,
      };
    });

    return result;
  } catch {
    // Fallback to in-memory limiter if DB table is unreachable (e.g. unit tests)
    return checkRateLimit(key, limit, windowSeconds);
  }
}

export function resetRateLimit(key: string): void {
  store.delete(key);
}

export async function resetPersistentRateLimit(key: string): Promise<void> {
  store.delete(key);
  try {
    await prisma.rateLimitEntry.delete({ where: { key } });
  } catch {
    // Ignore missing key
  }
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return headers.get("x-real-ip")?.trim() || "unknown";
}

export const RateLimits = {
  STAFF_LOGIN: { limit: 5, windowSeconds: 15 * 60 },
  CHECKOUT_INTENT: { limit: 10, windowSeconds: 60 },
  ORDER_TRACKING: { limit: 15, windowSeconds: 60 },
  DOCUMENT_UPLOAD: { limit: 300, windowSeconds: 15 * 60 },
  STOREFRONT_SEARCH: { limit: 30, windowSeconds: 60 },
};
