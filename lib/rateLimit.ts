/**
 * Best-effort, in-memory rate limiting for the public AI routes.
 *
 * Each IP address gets one shared bucket of 10 requests per minute across both
 * `/api/analyze` and `/api/assume`. Serverless instances do not share memory,
 * so a caller can exceed the limit by hitting different instances; this only
 * slows casual misuse and is not a substitute for a shared store or auth.
 */

export const RATE_LIMIT_MAX = 10;
export const RATE_LIMIT_WINDOW_MS = 60_000;

export type RateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
};

type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();

/** Read the caller IP from the headers a hosting proxy sets. */
export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) return forwarded;

  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "unknown";
}

/** Count one request for `key`; callers decide what to do when `allowed` is false. */
export function checkRateLimit(key: string, now = Date.now()): RateLimitResult {
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    if (buckets.size >= 10_000) {
      for (const [bucketKey, bucket] of buckets) {
        if (bucket.resetAt <= now) buckets.delete(bucketKey);
      }
    }
    buckets.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return {
      allowed: true,
      limit: RATE_LIMIT_MAX,
      remaining: RATE_LIMIT_MAX - 1,
      retryAfterSeconds: 0,
    };
  }

  if (existing.count >= RATE_LIMIT_MAX) {
    return {
      allowed: false,
      limit: RATE_LIMIT_MAX,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    limit: RATE_LIMIT_MAX,
    remaining: RATE_LIMIT_MAX - existing.count,
    retryAfterSeconds: 0,
  };
}

/** Clear all buckets. Used by tests so cases do not leak state into each other. */
export function resetRateLimit(): void {
  buckets.clear();
}

/** Shared 429 response with a friendly message and a `Retry-After` header. */
export function rateLimitResponse(retryAfterSeconds: number): Response {
  return Response.json(
    {
      error: `Too many requests from this network. Please wait about ${retryAfterSeconds} seconds and try again. Demo mode still works.`,
      code: "RATE_LIMITED",
    },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfterSeconds) },
    },
  );
}

