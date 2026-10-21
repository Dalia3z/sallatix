/**
 * In-memory rate limiter for sensitive authentication endpoints.
 *
 * This is a documented, safe *development* alternative: it is per-process and
 * resets on restart. A production deployment must use a shared, persistent
 * store (e.g. Redis/Upstash) so limits apply across instances. It is still
 * enforced here so the login surface is never left unbounded in development.
 */

const WINDOW_MS = 60_000;
const MAX_ATTEMPTS = 5;
const MAX_ENTRIES = 10_000;

interface Entry {
  count: number;
  resetAt: number;
}

const store = new Map<string, Entry>();

function prune(): void {
  if (store.size <= MAX_ENTRIES) return;
  const now = Date.now();
  for (const [key, entry] of store) {
    if (entry.resetAt <= now) store.delete(key);
  }
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds?: number;
}

export function checkRateLimit(key: string): RateLimitResult {
  const now = Date.now();
  const entry = store.get(key);

  if (!entry || entry.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + WINDOW_MS });
    prune();
    return { allowed: true };
  }

  entry.count += 1;
  if (entry.count > MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000),
    };
  }
  return { allowed: true };
}

/** Test helper: reset the in-memory store between tests. */
export function __resetRateLimitStore(): void {
  store.clear();
}
