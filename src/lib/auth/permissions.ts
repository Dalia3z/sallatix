/**
 * Super Admin authorization model (pure, framework-agnostic).
 *
 * Roles and permissions are checked SERVER-SIDE only. The client is never
 * trusted for a role or permission. A hidden navigation link is not a security
 * control — every route/query/mutation must call the guard functions here or
 * in `authorize.ts`.
 *
 * Least privilege: SUPER_ADMIN > ADMIN > SUPPORT_AGENT.
 */

export type AdminRole = "SUPER_ADMIN" | "ADMIN" | "SUPPORT_AGENT";

export const ADMIN_ROLES: readonly AdminRole[] = [
  "SUPER_ADMIN",
  "ADMIN",
  "SUPPORT_AGENT",
];

export const ALL_PERMISSIONS = [
  "admin.access",
  "admin.dashboard.view",
  "admin.users.view",
  "admin.users.manage",
  "admin.catalog.view",
  "admin.catalog.moderate",
  "admin.categories.manage",
  "admin.orders.view",
  "admin.orders.delete",
  "admin.logistics.view",
  "admin.carriers.manage",
  "admin.returns.view",
  "admin.returns.resolve",
  "admin.disputes.view",
  "admin.disputes.resolve",
  "admin.settlements.view",
  "admin.settlements.reconcile",
  "admin.payments.view",
  "admin.payments.configure",
  "admin.ai.view",
  "admin.ai.manage",
  "admin.seo.view",
  "admin.notifications.view",
  "admin.support.manage",
  "admin.settings.view",
  "admin.settings.manage",
  "admin.security.view",
  "admin.security.manage",
  "admin.integrations.view",
  "admin.jobs.manage",
  "admin.reports.view",
  "admin.reports.export",
] as const;

export type Permission = (typeof ALL_PERMISSIONS)[number];

/** Permissions reserved for the platform owner (SUPER_ADMIN). */
const SUPER_ADMIN_ONLY: readonly Permission[] = [
  "admin.users.manage", // grant/revoke roles (privilege escalation surface)
  "admin.orders.delete", // deleting a sale is irreversible; the owner only
  "admin.payments.configure", // payment-provider secrets
  "admin.security.manage", // session revocation, security policy
];

/** Least-privilege read + ticket-management set for support/operational staff. */
const SUPPORT_AGENT_PERMISSIONS: readonly Permission[] = [
  "admin.access",
  "admin.dashboard.view",
  "admin.users.view",
  "admin.catalog.view",
  "admin.orders.view",
  "admin.logistics.view",
  "admin.returns.view",
  "admin.disputes.view",
  "admin.settlements.view",
  "admin.payments.view",
  "admin.notifications.view",
  "admin.support.manage",
  "admin.security.view",
  "admin.integrations.view",
  "admin.reports.view",
];

function buildRolePermissions(
  subtract: readonly Permission[] = [],
): ReadonlySet<Permission> {
  const set = new Set<Permission>(ALL_PERMISSIONS);
  for (const p of subtract) set.delete(p);
  return set;
}

export const ROLE_PERMISSIONS: Readonly<Record<AdminRole, ReadonlySet<Permission>>> = {
  SUPER_ADMIN: buildRolePermissions(),
  ADMIN: buildRolePermissions(SUPER_ADMIN_ONLY),
  SUPPORT_AGENT: new Set<Permission>(SUPPORT_AGENT_PERMISSIONS),
};

export function isAdminRole(role: string): role is AdminRole {
  return (ADMIN_ROLES as readonly string[]).includes(role);
}

export function hasPermission(
  role: AdminRole,
  permission: Permission,
): boolean {
  return ROLE_PERMISSIONS[role].has(permission);
}

export function hasAnyPermission(
  role: AdminRole,
  permissions: readonly Permission[],
): boolean {
  return permissions.some((p) => hasPermission(role, p));
}

export function missingPermissions(
  role: AdminRole,
  permissions: readonly Permission[],
): Permission[] {
  return permissions.filter((p) => !hasPermission(role, p));
}

/** Roles that a user account may hold (mirrors the Prisma UserRole enum). */
export type AssignableRole =
  | "BUYER"
  | "SELLER"
  | "SELLER_STAFF"
  | "SUPPORT_AGENT"
  | "CARRIER_OPERATOR"
  | "ADMIN"
  | "SUPER_ADMIN";

/** Roles a visitor may self-assign at registration (never admin/support). */
export const SELF_SERVICE_ROLES = [
  "BUYER",
  "SELLER",
  "CARRIER_OPERATOR",
] as const;

export type SelfServiceRole = (typeof SELF_SERVICE_ROLES)[number];

export function isSelfServiceRole(role: string): role is SelfServiceRole {
  return (SELF_SERVICE_ROLES as readonly string[]).includes(role);
}

/**
 * Privilege-escalation guard. An actor may only assign a role at or below
 * their own administrative tier; non-admin roles are assignable by ADMIN+.
 *
 * - SUPER_ADMIN can assign any role.
 * - ADMIN can assign non-admin roles and SUPPORT_AGENT, but NOT ADMIN/SUPER_ADMIN.
 * - SUPPORT_AGENT can assign nothing.
 */
export function canAssignRole(
  actor: AdminRole,
  target: AssignableRole,
): boolean {
  switch (actor) {
    case "SUPER_ADMIN":
      return true;
    case "ADMIN":
      return (
        target === "BUYER" ||
        target === "SELLER" ||
        target === "SELLER_STAFF" ||
        target === "CARRIER_OPERATOR" ||
        target === "SUPPORT_AGENT"
      );
    case "SUPPORT_AGENT":
      return false;
  }
}
