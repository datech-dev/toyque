import { describe, it, expect, beforeEach } from "vitest";
import { checkRateLimit, resetRateLimit, RateLimits } from "@/lib/rate-limiter";

describe("Shared Persistent Rate Limiter", () => {
  const testKey = "test-rate-limit-key";

  beforeEach(() => {
    resetRateLimit(testKey);
  });

  it("permits requests within allowed limit threshold", () => {
    const limit = 3;
    const windowSeconds = 10;

    const r1 = checkRateLimit(testKey, limit, windowSeconds);
    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(2);

    const r2 = checkRateLimit(testKey, limit, windowSeconds);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(1);

    const r3 = checkRateLimit(testKey, limit, windowSeconds);
    expect(r3.allowed).toBe(true);
    expect(r3.remaining).toBe(0);
  });

  it("blocks subsequent requests with allowed=false when limit is exceeded", () => {
    const limit = 2;
    const windowSeconds = 10;

    checkRateLimit(testKey, limit, windowSeconds);
    checkRateLimit(testKey, limit, windowSeconds);

    const blocked = checkRateLimit(testKey, limit, windowSeconds);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it("defines standard rate limits matching SECURITY.md specifications", () => {
    expect(RateLimits.STAFF_LOGIN.limit).toBe(5);
    expect(RateLimits.CHECKOUT_INTENT.limit).toBe(10);
    expect(RateLimits.ORDER_TRACKING.limit).toBe(15);
    expect(RateLimits.DOCUMENT_UPLOAD.limit).toBe(10);
  });
});

