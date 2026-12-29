/**
 * Server-side authorization context.
 *
 * IMPORTANT: this module must only be imported from server components, Server
 * Actions, or Route Handlers — never from client components.
 *
 * The role is always reloaded from the database for every request; the session
 * token carries only the user id. A client-supplied role is never trusted.
 *
 * The token is checked against its `sessions` row on every request: a session
 * that was signed out, revoked, or has expired stops working even though the
 * cookie is still signed correctly.
 */
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { resolveSessionSecret } from "@/lib/env";
import { SESSION_COOKIE_NAME, verifySessionToken } from "./session";
import { refreshSession } from "./session-cookie";
import { hasPermission, isAdminRole, type Permission } from "./permissions";

/** Refresh the session cookie at most once per day of continuous activity. */
const SESSION_REFRESH_THRESHOLD_SECONDS = 60 * 60 * 24;

export interface AuthContext {
  userId: string;
  role: string;
  sessionId: string;
}

export class AuthError extends Error {
  readonly code: "UNAUTHENTICATED" | "FORBIDDEN";
  constructor(code: "UNAUTHENTICATED" | "FORBIDDEN", message: string) {
    super(message);
    this.name = "AuthError";
    this.code = code;
  }
}

/**
 * Resolve the current user context from the session cookie: the signature, the
 * session row behind it, and the user's current role. Returns null (fail
 * closed) on any error, including a missing or invalid session, a revoked or
 * expired one, an inactive user, or an unreachable database.
 */
export async function getAuthContext(): Promise<AuthContext | null> {
  try {
    // Preview deployments sign with their own secret, so this is the one
    // place that decides which key a cookie must carry.
    const secret = resolveSessionSecret();
    if (!secret) return null;

    const store = await cookies();
    const token = store.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const payload = verifySessionToken(token, secret);
    if (!payload) return null;

    // One query for the session and its user: the row is what makes the token
    // revocable, so it is read on every authenticated request rather than
    // trusted from the cookie.
    const session = await prisma.session.findUnique({
      where: { id: payload.sid },
      select: {
        id: true,
        userId: true,
        expiresAt: true,
        revokedAt: true,
        user: { select: { id: true, role: true, status: true } },
      },
    });

    if (!session) return null;
    if (session.revokedAt) return null;
    if (session.expiresAt.getTime() <= Date.now()) return null;
    if (session.userId !== payload.sub) return null;

    const user = session.user;
    if (!user || user.status !== "ACTIVE") return null;

    // Sliding session: keep the user signed in while they are active. A
    // failure to re-issue the cookie (a Server Component cannot set one) must
    // not sign the visitor out; the session itself is still valid.
    if (Date.now() / 1000 - payload.iat > SESSION_REFRESH_THRESHOLD_SECONDS) {
      try {
        await refreshSession(user.id, payload.sid);
      } catch {
        // Keep the request authenticated with the session it already has.
      }
    }

    return { userId: user.id, role: user.role, sessionId: payload.sid };
  } catch {
    // Fail closed. Do not leak the reason to the client.
    return null;
  }
}

/**
 * Require an authenticated admin with the given permission. Returns the context
 * or null (fail closed). Used by Server Actions and Route Handlers that perform
 * privileged mutations.
 */
export async function requireAdminPermission(
  permission: Permission,
): Promise<AuthContext | null> {
  const ctx = await getAuthContext();
  if (!ctx) return null;
  if (!isAdminRole(ctx.role)) return null;
  if (!hasPermission(ctx.role, permission)) return null;
  return ctx;
}
