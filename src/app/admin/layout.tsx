import type { ReactNode } from "react";
import { getAuthContext } from "@/lib/auth/authorize";
import { isAdminRole } from "@/lib/auth/permissions";
import { AdminShell } from "./_components/admin-shell";
import { UnauthorizedState } from "./_components/ui";

/**
 * Super Admin area layout. Authorization is enforced here (server-side) for
 * every page under /admin. Fails closed: no session or a non-admin role renders
 * an unauthorized state — never the admin UI.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const ctx = await getAuthContext();
  if (!ctx) return <UnauthorizedState reason="unauthenticated" />;
  if (!isAdminRole(ctx.role)) return <UnauthorizedState reason="forbidden" />;
  return <AdminShell role={ctx.role}>{children}</AdminShell>;
}
