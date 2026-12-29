import { createHmac, timingSafeEqual } from "node:crypto";
import { resolveSessionSecret } from "@/lib/env";

/**
 * Signed, expiring links to an order.
 *
 * A guest has no account, so there is no order history to sign in to and no
 * session to read: the only way to show a guest their order is a link they
 * hold. The token is an HMAC over the target id and an expiry, keyed with the
 * session secret, so a link cannot be guessed, cannot be edited to point at
 * someone else's order, and stops working on its own.
 */

const LINK_TTL_DAYS = 90;
const DAY_MS = 86_400_000;

export type OrderLinkKind = "order" | "group";

export interface OrderLinkTarget {
  kind: OrderLinkKind;
  id: string;
}

function signingKey(): string {
  try {
    return resolveSessionSecret();
  } catch {
    // No secret configured: no links, rather than links signed with nothing.
    return "";
  }
}

function sign(payload: string): string | null {
  const key = signingKey();
  if (!key) return null;
  return createHmac("sha256", key).update(payload).digest("base64url");
}

/** Build a signed token for an order or an order group. Null when no secret is set. */
export function createOrderLinkToken(
  target: OrderLinkTarget,
  now: number = Date.now(),
): string | null {
  const payload = `${target.kind}:${target.id}:${now + LINK_TTL_DAYS * DAY_MS}`;
  const signature = sign(payload);
  if (!signature) return null;
  return `${Buffer.from(payload, "utf8").toString("base64url")}.${signature}`;
}

/** Verify a token and return what it points at, or null when it is invalid or expired. */
export function verifyOrderLinkToken(
  token: string,
  now: number = Date.now(),
): OrderLinkTarget | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  if (!encoded || !signature) return null;

  let payload: string;
  try {
    payload = Buffer.from(encoded, "base64url").toString("utf8");
  } catch {
    return null;
  }

  const expected = sign(payload);
  if (!expected) return null;

  const given = Buffer.from(signature);
  const wanted = Buffer.from(expected);
  if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) return null;

  const [kind, id, expiresRaw] = payload.split(":");
  if ((kind !== "order" && kind !== "group") || !id) return null;

  const expires = Number(expiresRaw);
  if (!Number.isFinite(expires) || expires < now) return null;

  return { kind, id };
}

/** The path a buyer can open, or null when links are not configured. */
export function orderLinkPath(
  target: OrderLinkTarget,
  now: number = Date.now(),
): string | null {
  const token = createOrderLinkToken(target, now);
  return token ? `/order/${token}` : null;
}
