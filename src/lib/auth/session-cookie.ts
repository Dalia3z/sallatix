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
import {
  createSessionPayload,
  generateSessionId,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "./session";

export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET ?? "";
  if (!secret) {
    throw new Error("SESSION_SECRET is not configured. Refusing to issue a session.");
  }
  return secret;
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

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE_NAME);
}
