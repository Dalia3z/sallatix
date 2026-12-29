/**
 * Shared rate limiter for the actions where an unbounded number of attempts
 * costs something: signing in, creating an account, and placing an order.
 *
 * The counter lives in Postgres, the database the store already runs on, not in
 * the memory of whichever function served the request. On Vercel a request can
 * land on any instance, and instances are created and thrown away all day, so
 * an in-memory Map only ever counted one instance's share of the traffic and
 * started again from zero on every cold start. That is what the audit found: a
 * limit in name only.
 *
 * One atomic upsert per check, on a fixed window. A fixed window can let twice
 * the limit through around a boundary, which is the price of a single statement
 * and is irrelevant at the sizes here.
 */
import { prisma } from "@/lib/db";

export interface RateLimitRule {
  /** Attempts allowed inside one window. */
  limit: number;
  /** Window length in seconds. */
  windowSeconds: number;
}

export interface RateLimitResult {
  allowed: boolean;
  count: number;
  limit: number;
  remaining: number;
  /** Seconds until the window rolls over. */
  retryAfterSeconds: number;
}

/**
 * The limits. Each one is set so a person doing the thing normally never meets
 * it: a buyer places one order, someone who mistyped a password tries a handful
 * of times. Morocco's mobile carriers put many subscribers behind one address,
 * so the per-IP order limit is the loosest of the three and the per-phone and
 * per-e-mail limits do the real work.
 */
export const RATE_LIMITS = {
  /** Sign-in attempts from one address, in 15 minutes. */
  loginPerIp: { limit: 20, windowSeconds: 15 * 60 },
  /** Sign-in attempts against one account, in 15 minutes, from any address. */
  loginPerEmail: { limit: 8, windowSeconds: 15 * 60 },
  /** Accounts created from one address, in an hour. */
  registerPerIp: { limit: 5, windowSeconds: 60 * 60 },
  /** Orders from one address, in an hour. Loose on purpose: carrier NAT. */
  orderPerIp: { limit: 30, windowSeconds: 60 * 60 },
  /** Orders from one account, in an hour. */
  orderPerUser: { limit: 10, windowSeconds: 60 * 60 },
  /** Orders to one e-mail address, in an hour. */
  orderPerEmail: { limit: 5, windowSeconds: 60 * 60 },
  /** Orders to one phone number, in an hour. */
  orderPerPhone: { limit: 5, windowSeconds: 60 * 60 },
} as const satisfies Record<string, RateLimitRule>;

/** Start of the fixed window `now` falls in. */
export function windowStartFor(now: number, windowSeconds: number): Date {
  const size = windowSeconds * 1000;
  return new Date(Math.floor(now / size) * size);
}

/** Turn a counter value into a verdict. Pure, so it needs no database to test. */
export function verdictFor(
  count: number,
  rule: RateLimitRule,
  windowStart: number,
  now: number,
): RateLimitResult {
  const resetAt = windowStart + rule.windowSeconds * 1000;
  return {
    allowed: count <= rule.limit,
    count,
    limit: rule.limit,
    remaining: Math.max(0, rule.limit - count),
    retryAfterSeconds: Math.max(0, Math.ceil((resetAt - now) / 1000)),
  };
}

/** Whole minutes to quote back to a blocked visitor, never less than one. */
export function retryMinutes(result: RateLimitResult): number {
  return Math.max(1, Math.ceil(result.retryAfterSeconds / 60));
}

/** Old windows are dead weight; clear them out now and then. */
async function pruneIfDue(now: number): Promise<void> {
  if (Math.random() > 0.02) return;
  try {
    await prisma.$executeRaw`
      DELETE FROM "rate_limit_counters"
      WHERE "windowStart" < ${new Date(now - 2 * 24 * 60 * 60 * 1000)}
    `;
  } catch {
    // Housekeeping only: a failed prune must never fail the request.
  }
}

/**
 * Count one attempt against `key` and say whether it is allowed.
 *
 * If the counter cannot be reached the attempt is allowed and the failure is
 * logged: every action behind this limiter needs the database anyway, so an
 * unreachable database has already stopped the thing being protected, and
 * turning that outage into "nobody can sign in" would help no one. The log line
 * is the signal that the limiter is not doing its job.
 */
export async function consumeRateLimit(
  key: string,
  rule: RateLimitRule,
  now = Date.now(),
): Promise<RateLimitResult> {
  const windowStart = windowStartFor(now, rule.windowSeconds);
  try {
    const rows = await prisma.$queryRaw<Array<{ count: number }>>`
      INSERT INTO "rate_limit_counters" ("key", "windowStart", "count", "updatedAt")
      VALUES (${key}, ${windowStart}, 1, now())
      ON CONFLICT ("key", "windowStart")
      DO UPDATE SET "count" = "rate_limit_counters"."count" + 1, "updatedAt" = now()
      RETURNING "count"
    `;
    const count = Number(rows[0]?.count ?? 1);
    void pruneIfDue(now);
    return verdictFor(count, rule, windowStart.getTime(), now);
  } catch (error) {
    console.error(
      "rate limiter unavailable, allowing the attempt:",
      error instanceof Error ? error.message : error,
    );
    return { allowed: true, count: 0, limit: rule.limit, remaining: rule.limit, retryAfterSeconds: 0 };
  }
}
