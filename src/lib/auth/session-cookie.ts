/**
 * Session cookie helpers (server-side only).
 *
 * The cookie carries an HMAC-signed token whose payload holds only the user id
 * and a session id (see session.ts); the role is always reloaded from the
 * database. What the token cannot do on its own is stop working: a signature
 * stays valid until it expires, however many days that is and whoever holds it.
 *
 * So every token now has a row in `sessions`. Signing out revokes the row, and
 * a row can be revoked straight in the database when a cookie is reported
 * stolen, which kills that cookie on its next request instead of leaving it
 * valid for the rest of its month.
 *
 * Cookie flags are unchanged: HttpOnly, Secure in production, SameSite=Lax,
 * scoped to `/`.
 */
import { cookies, headers } from "next/headers";
import { prisma } from "@/lib/db";
import { getServerEnv, resolveSessionSecret } from "../env";
import {
  createSessionPayload,
  generateSessionId,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
} from "./session";

export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days, rolling (refreshed on activity)

function getSessionSecret(): string {
  // Validates SESSION_SECRET (>= 32 chars) and throws a clear error if invalid.
  return getServerEnv().SESSION_SECRET;
}

function cookieOptions(expires: Date) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    expires,
  };
}

/**
 * What the session row records about where it was opened. Best effort: a
 * missing header must never stop a sign-in.
 */
async function requestFingerprint(): Promise<{ ipAddress: string | null; userAgent: string | null }> {
  try {
    const h = await headers();
    const forwarded = h.get("x-forwarded-for");
    const lastForwarded = forwarded
      ?.split(",")
      .map((part) => part.trim())
      .filter(Boolean)
      .pop();
    return {
      ipAddress: h.get("x-real-ip")?.trim() ?? lastForwarded ?? null,
      userAgent: h.get("user-agent")?.slice(0, 300) ?? null,
    };
  } catch {
    return { ipAddress: null, userAgent: null };
  }
}

/** Sessions that expired more than a week ago are only clutter. */
async function pruneExpired(): Promise<void> {
  if (Math.random() > 0.05) return;
  try {
    await prisma.session.deleteMany({
      where: { expiresAt: { lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
    });
  } catch {
    // Housekeeping only.
  }
}

export async function createSession(userId: string): Promise<void> {
  const secret = getSessionSecret();
  const sid = generateSessionId();
  const payload = createSessionPayload(userId, sid, SESSION_TTL_SECONDS);
  const token = signSessionToken(payload, secret);
  const fingerprint = await requestFingerprint();

  // The row is written before the cookie is handed out, so a cookie can never
  // exist for a session the server does not know about.
  await prisma.session.create({
    data: {
      id: sid,
      userId,
      expiresAt: new Date(payload.exp * 1000),
      ipAddress: fingerprint.ipAddress,
      userAgent: fingerprint.userAgent,
    },
  });
  void pruneExpired();

  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, cookieOptions(new Date(payload.exp * 1000)));
}

/**
 * Rolling session: re-issue the cookie with a fresh expiry, keeping the same
 * session id, and push the row's expiry out to match. Returns false when the
 * session is gone or revoked, so the caller can treat it as signed out instead
 * of handing back a cookie for a session that no longer exists.
 */
export async function refreshSession(userId: string, sessionId: string): Promise<boolean> {
  const secret = getSessionSecret();
  const payload = createSessionPayload(userId, sessionId, SESSION_TTL_SECONDS);
  const token = signSessionToken(payload, secret);
  const expiresAt = new Date(payload.exp * 1000);

  const updated = await prisma.session.updateMany({
    where: { id: sessionId, userId, revokedAt: null },
    data: { lastSeenAt: new Date(), expiresAt },
  });
  if (updated.count === 0) return false;

  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, cookieOptions(expiresAt));
  return true;
}

/**
 * Sign out: revoke the session row, then clear the cookie.
 *
 * The row is what matters. Clearing the cookie alone leaves a token that keeps
 * working if a copy of it was taken, which is exactly the case this is for.
 */
export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;

  if (token) {
    try {
      const secret = resolveSessionSecret();
      const payload = verifySessionToken(token, secret);
      if (payload) {
        await prisma.session.updateMany({
          where: { id: payload.sid, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
    } catch {
      // A database we cannot reach must not trap someone in a session: the
      // cookie is cleared below either way.
    }
  }

  store.delete(SESSION_COOKIE_NAME);
}
