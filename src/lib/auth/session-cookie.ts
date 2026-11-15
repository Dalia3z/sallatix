/**
 * Session cookie helpers (server-side only).
 *
 * Uses HMAC-signed, stateless tokens (see session.ts). The token carries only
 * the user id; the role/ownership is always reloaded from the database.
 *
 * Security: HttpOnly, Secure in production, SameSite=Lax, scoped to `/`.
 * Server-side revocation (a persistent session store) is a deferred follow-up;
 * logout clears the cookie, and tokens expire (7 days).
 */
import { cookies } from "next/headers";
import { getServerEnv } from "../env";
import {
  createSessionPayload,
  generateSessionId,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "./session";

export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days, rolling (refreshed on activity)

function getSessionSecret(): string {
  // Validates SESSION_SECRET (>= 32 chars) and throws a clear error if invalid.
  return getServerEnv().SESSION_SECRET;
}

export async function createSession(userId: string): Promise<void> {
  const secret = getSessionSecret();
  const sid = generateSessionId();
  const payload = createSessionPayload(userId, sid, SESSION_TTL_SECONDS);
  const token = signSessionToken(payload, secret);

  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(payload.exp * 1000),
  });
}

/**
 * Rolling/sliding session: re-issue the cookie with a fresh expiry, keeping the
 * same session id. Called on activity so the user stays signed in until they
 * explicitly sign out (or are idle for the full TTL).
 */
export async function refreshSession(userId: string, sessionId: string): Promise<void> {
  const secret = getSessionSecret();
  const payload = createSessionPayload(userId, sessionId, SESSION_TTL_SECONDS);
  const token = signSessionToken(payload, secret);

  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(payload.exp * 1000),
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE_NAME);
}
