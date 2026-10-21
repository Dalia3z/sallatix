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

    return { userId: user.id, role: user.role, sessionId: payload.sid };
  } catch {
    // Fail closed. Do not leak the reason to the client.
    return null;
  }
}
