/**
 * Server-side authorization context.
 *
 * IMPORTANT: this module must only be imported from server components, Server
 * Actions, or Route Handlers — never from client components.
 *
 * The role is always reloaded from the database for every request; the session
 * token carries only the user id. A client-supplied role is never trusted.
 */
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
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

function getSessionSecret(): string {
  return process.env.SESSION_SECRET ?? "";
}

/**
 * Resolve the current user context from the session cookie, reloading the role
 * from the database. Returns null (fail closed) on any error, including a
 * missing session, invalid token, inactive user, or unreachable database.
 */
export async function getAuthContext(): Promise<AuthContext | null> {
  try {
    const secret = getSessionSecret();
    if (!secret) return null;

    const store = await cookies();
    const token = store.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const payload = verifySessionToken(token, secret);
    if (!payload) return null;

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, role: true, status: true },
    });
    if (!user || user.status !== "ACTIVE") return null;

    // Sliding session: keep the user signed in while they are active.
    if (Date.now() / 1000 - payload.iat > SESSION_REFRESH_THRESHOLD_SECONDS) {
      await refreshSession(user.id, payload.sid);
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
