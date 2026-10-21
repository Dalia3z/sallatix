/**
 * Credential authentication (server-side only).
 *
 * Returns null for *any* failure — unknown email, wrong password, inactive
 * account, or missing password — so the response cannot be used to enumerate
 * which accounts exist.
 */
import { prisma } from "@/lib/db";
import { verifyPassword } from "./password";

export async function authenticate(
  email: string,
  password: string,
): Promise<{ id: string; role: string } | null> {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !password) return null;

  const user = await prisma.user.findUnique({
    where: { email: normalized },
    select: { id: true, passwordHash: true, status: true, role: true },
  });

  if (!user || user.status !== "ACTIVE" || !user.passwordHash) return null;

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) return null;

  return { id: user.id, role: user.role };
}
