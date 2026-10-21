/**
 * Page-level guard for the admin area.
 *
 * Every admin page calls `guardAdminPage(permission?)` before rendering data.
 * This is the server-side authorization check — not the UI. Navigation links
 * are hidden purely for UX; hiding a link never grants or denies access.
 */
import { getAuthContext } from "./authorize";
import { hasPermission, isAdminRole, type Permission } from "./permissions";

export type PageGuardResult =
  | { status: "ok"; userId: string; role: string }
  | { status: "unauthenticated" }
  | { status: "forbidden"; missing: Permission[] };

export async function guardAdminPage(
  permission?: Permission,
): Promise<PageGuardResult> {
  const ctx = await getAuthContext();
  if (!ctx) return { status: "unauthenticated" };
  if (!isAdminRole(ctx.role)) return { status: "forbidden", missing: [] };
  if (permission && !hasPermission(ctx.role, permission)) {
    return { status: "forbidden", missing: [permission] };
  }
  return { status: "ok", userId: ctx.userId, role: ctx.role };
}
