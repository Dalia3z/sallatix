import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Looking an order up from its reference and the e-mail used on it.
 *
 * Two rules shape this file:
 *
 * 1. A wrong reference and a wrong e-mail answer the same thing. If they did
 *    not, anyone could try references until the page changed its answer and
 *    learn which orders exist. Every failure path returns null, and a missing
 *    order still does the same comparison work as a real one.
 * 2. The lookup finds the signed link; it never reads the order out itself.
 *    So it cannot show a buyer anything the link page would not.
 */

/** References are minted as `ORD-` plus 8 hex characters, uppercase. */
export function normalizeReference(raw: string): string {
  return raw.trim().replace(/\s+/g, "").toUpperCase();
}

function digest(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

/** Constant-time comparison of two e-mail addresses, case and space insensitive. */
export function sameEmail(a: string, b: string): boolean {
  const left = digest(a.trim().toLowerCase());
  const right = digest(b.trim().toLowerCase());
  return timingSafeEqual(left, right);
}

export interface LookupOrder {
  contactEmail: string | null;
  buyer: { email: string } | null;
}

/**
 * Does this order belong to the e-mail given? A guest is reached at
 * contactEmail; an account order at the account's address. Null (no such
 * reference) runs the same comparison so a miss costs the same as a hit.
 */
export function orderMatchesEmail(order: LookupOrder | null, email: string): boolean {
  const stored = order?.contactEmail ?? order?.buyer?.email ?? "";
  // The dummy keeps the work identical when the reference does not exist.
  return sameEmail(stored, stored ? email : `no-order:${email}`);
}

// ---------------------------------------------------------------------------
// Attempt limits
// ---------------------------------------------------------------------------
//
// A buyer mistypes a reference or an e-mail once, maybe twice. Ten failures per
// ten minutes per address leaves room for that, including the many Moroccan
// mobile buyers who share one carrier IP, while capping a single address at
// 1,440 guesses a day. Against a reference space of 4.3 billion (8 hex
// characters) that is nothing. Per reference it is tighter: five failures per
// fifteen minutes, because a buyer who owns a reference does not need six
// tries, and this is what stops someone grinding one reference with different
// addresses.
//
// Only failures count. A buyer who knows their own reference and e-mail can
// check their order as often as they like.
//
// The store is per process, like the sign-in limiter in lib/auth/rate-limit:
// it holds for a single instance and resets on restart, so a deployment that
// spans instances should move these counters to a shared store. The limits are
// applied here regardless so the surface is never unbounded.

const IP_WINDOW_MS = 10 * 60_000;
const IP_MAX_FAILURES = 10;
const REF_WINDOW_MS = 15 * 60_000;
const REF_MAX_FAILURES = 5;
const MAX_KEYS = 5_000;

const failures = new Map<string, number[]>();

function referenceKey(reference: string): string {
  // Keep references out of memory in the clear: the key only has to be stable.
  return `ref:${createHash("sha256").update(reference, "utf8").digest("hex").slice(0, 32)}`;
}

function recent(key: string, windowMs: number, now: number): number[] {
  const stamps = failures.get(key);
  if (!stamps) return [];
  const kept = stamps.filter((at) => at > now - windowMs);
  if (kept.length === 0) failures.delete(key);
  else if (kept.length !== stamps.length) failures.set(key, kept);
  return kept;
}

function prune(now: number): void {
  if (failures.size <= MAX_KEYS) return;
  for (const key of [...failures.keys()]) {
    const windowMs = key.startsWith("ip:") ? IP_WINDOW_MS : REF_WINDOW_MS;
    if (recent(key, windowMs, now).length === 0) failures.delete(key);
    if (failures.size <= MAX_KEYS) break;
  }
}

export interface LookupVerdict {
  allowed: boolean;
  retryAfterSeconds?: number;
}

function verdictFor(stamps: number[], max: number, windowMs: number, now: number): LookupVerdict {
  if (stamps.length < max) return { allowed: true };
  const oldest = stamps[stamps.length - max] ?? stamps[0] ?? now;
  const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
  return { allowed: false, retryAfterSeconds };
}

/** Whether this address and reference may still be tried. */
export function checkOrderLookup(reference: string, ip: string, now: number = Date.now()): LookupVerdict {
  const byIp = verdictFor(recent(`ip:${ip}`, IP_WINDOW_MS, now), IP_MAX_FAILURES, IP_WINDOW_MS, now);
  if (!byIp.allowed) return byIp;
  return verdictFor(recent(referenceKey(reference), REF_WINDOW_MS, now), REF_MAX_FAILURES, REF_WINDOW_MS, now);
}

/** Count one failed attempt against both buckets. */
export function recordOrderLookupFailure(reference: string, ip: string, now: number = Date.now()): void {
  for (const key of [`ip:${ip}`, referenceKey(reference)]) {
    const stamps = recent(key, key.startsWith("ip:") ? IP_WINDOW_MS : REF_WINDOW_MS, now);
    stamps.push(now);
    failures.set(key, stamps);
  }
  prune(now);
}

/** Test helper: clear the counters between tests. */
export function __resetOrderLookupLimits(): void {
  failures.clear();
}
