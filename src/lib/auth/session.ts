/**
 * Session token primitives (pure, framework-agnostic).
 *
 * Tokens are HMAC-SHA256 signed and base64url encoded: `<payload>.<signature>`.
 * The payload carries only the user id and a session id — NEVER the role. The
 * role is always reloaded from the database on the server for every request,
 * so a client cannot forge or elevate its own role.
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export interface SessionPayload {
  sub: string; // user id
  sid: string; // session id
  iat: number; // issued-at (unix seconds)
  exp: number; // expiry (unix seconds)
}

export const SESSION_COOKIE_NAME = "sallatix_session";

export function generateSessionId(): string {
  return randomBytes(24).toString("base64url");
}

export function createSessionPayload(
  sub: string,
  sid: string,
  ttlSeconds: number,
  now = Date.now(),
): SessionPayload {
  const iat = Math.floor(now / 1000);
  return { sub, sid, iat, exp: iat + ttlSeconds };
}

function sign(header: string, secret: string): string {
  return createHmac("sha256", secret).update(header).digest("base64url");
}

export function signSessionToken(
  payload: SessionPayload,
  secret: string,
): string {
  const header = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  return `${header}.${sign(header, secret)}`;
}

export function verifySessionToken(
  token: string,
  secret: string,
  now = Date.now(),
): SessionPayload | null {
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const header = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  if (!header || !signature) return null;

  const expected = Buffer.from(sign(header, secret), "base64url");
  const provided = Buffer.from(signature, "base64url");
  if (provided.length !== expected.length) return null;
  if (!timingSafeEqual(provided, expected)) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(header, "base64url").toString("utf8"),
    ) as Partial<SessionPayload>;
    if (typeof payload.sub !== "string" || typeof payload.sid !== "string") {
      return null;
    }
    if (typeof payload.exp !== "number" || payload.exp * 1000 < now) {
      return null;
    }
    if (typeof payload.iat !== "number") return null;
    return payload as SessionPayload;
  } catch {
    return null;
  }
}
