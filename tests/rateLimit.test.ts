import { beforeEach, describe, expect, test } from "vitest";
import {
  RATE_LIMIT_MAX,
  RATE_LIMIT_WINDOW_MS,
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
  resetRateLimit,
} from "@/lib/rateLimit";

beforeEach(() => {
  resetRateLimit();
});

describe("checkRateLimit", () => {
  test("allows 10 requests per minute and blocks the 11th", () => {
    const start = 1_000_000;
    for (let i = 0; i < RATE_LIMIT_MAX; i++) {
      const result = checkRateLimit("1.2.3.4", start + i);
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(RATE_LIMIT_MAX - i - 1);
    }

    const blocked = checkRateLimit("1.2.3.4", start + RATE_LIMIT_MAX);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    expect(blocked.retryAfterSeconds).toBeLessThanOrEqual(60);
  });

  test("tracks each IP separately", () => {
    for (let i = 0; i < RATE_LIMIT_MAX; i++) checkRateLimit("1.2.3.4");
    expect(checkRateLimit("1.2.3.4").allowed).toBe(false);
    expect(checkRateLimit("5.6.7.8").allowed).toBe(true);
  });

  test("resets after the one-minute window", () => {
    const start = 2_000_000;
    for (let i = 0; i < RATE_LIMIT_MAX; i++) checkRateLimit("1.2.3.4", start);
    expect(checkRateLimit("1.2.3.4", start + RATE_LIMIT_WINDOW_MS - 1).allowed).toBe(false);
    expect(checkRateLimit("1.2.3.4", start + RATE_LIMIT_WINDOW_MS).allowed).toBe(true);
  });
});

describe("getClientIp", () => {
  test("uses the first address in x-forwarded-for", () => {
    const req = new Request("https://example.test/api/analyze", {
      headers: { "x-forwarded-for": "203.0.113.9, 10.0.0.1" },
    });
    expect(getClientIp(req)).toBe("203.0.113.9");
  });

  test("falls back to x-real-ip and then a shared key", () => {
    expect(
      getClientIp(
        new Request("https://example.test/api/analyze", { headers: { "x-real-ip": "203.0.113.7" } }),
      ),
    ).toBe("203.0.113.7");
    expect(getClientIp(new Request("https://example.test/api/analyze"))).toBe("unknown");
  });
});

describe("rateLimitResponse", () => {
  test("returns 429 with a friendly message and Retry-After header", async () => {
    const res = rateLimitResponse(42);
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("42");
    const data = await res.json();
    expect(data.code).toBe("RATE_LIMITED");
    expect(data.error).toContain("Too many requests");
    expect(data.error).toContain("42 seconds");
  });
});

