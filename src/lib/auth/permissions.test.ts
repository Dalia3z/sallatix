import { describe, expect, it } from "vitest";
import {
  ALL_PERMISSIONS,
  canAssignRole,
  hasAnyPermission,
  hasPermission,
  isAdminRole,
  missingPermissions,
  ROLE_PERMISSIONS,
} from "./permissions";

describe("role permission matrix", () => {
  it("grants SUPER_ADMIN every permission", () => {
    for (const p of ALL_PERMISSIONS) {
      expect(hasPermission("SUPER_ADMIN", p), p).toBe(true);
    }
  });

  it("withholds super-admin-only permissions from ADMIN", () => {
    expect(hasPermission("ADMIN", "admin.users.manage")).toBe(false);
    expect(hasPermission("ADMIN", "admin.payments.configure")).toBe(false);
    expect(hasPermission("ADMIN", "admin.security.manage")).toBe(false);
    // Still has broad operational permissions.
    expect(hasPermission("ADMIN", "admin.catalog.moderate")).toBe(true);
    expect(hasPermission("ADMIN", "admin.disputes.resolve")).toBe(true);
    expect(hasPermission("ADMIN", "admin.settings.manage")).toBe(true);
  });

  it("gives SUPPORT_AGENT a least-privilege, read-mostly set", () => {
    expect(hasPermission("SUPPORT_AGENT", "admin.access")).toBe(true);
    expect(hasPermission("SUPPORT_AGENT", "admin.orders.view")).toBe(true);
    expect(hasPermission("SUPPORT_AGENT", "admin.support.manage")).toBe(true);
    // No destructive or sensitive operations.
    expect(hasPermission("SUPPORT_AGENT", "admin.users.manage")).toBe(false);
    expect(hasPermission("SUPPORT_AGENT", "admin.disputes.resolve")).toBe(false);
    expect(hasPermission("SUPPORT_AGENT", "admin.settlements.reconcile")).toBe(false);
    expect(hasPermission("SUPPORT_AGENT", "admin.settings.manage")).toBe(false);
    expect(hasPermission("SUPPORT_AGENT", "admin.reports.export")).toBe(false);
  });
});

describe("isAdminRole", () => {
  it("recognizes admin roles only", () => {
    expect(isAdminRole("SUPER_ADMIN")).toBe(true);
    expect(isAdminRole("ADMIN")).toBe(true);
    expect(isAdminRole("SUPPORT_AGENT")).toBe(true);
    expect(isAdminRole("BUYER")).toBe(false);
    expect(isAdminRole("SELLER")).toBe(false);
    expect(isAdminRole("")).toBe(false);
  });
});

describe("hasAnyPermission / missingPermissions", () => {
  it("reports missing permissions for a role", () => {
    const missing = missingPermissions("SUPPORT_AGENT", [
      "admin.orders.view",
      "admin.settings.manage",
    ]);
    expect(missing).toEqual(["admin.settings.manage"]);
  });

  it("hasAnyPermission returns true when at least one is granted", () => {
    expect(
      hasAnyPermission("SUPPORT_AGENT", [
        "admin.settings.manage",
        "admin.orders.view",
      ]),
    ).toBe(true);
    expect(
      hasAnyPermission("SUPPORT_AGENT", [
        "admin.settings.manage",
        "admin.users.manage",
      ]),
    ).toBe(false);
  });
});

describe("canAssignRole (privilege-escalation guard)", () => {
  it("allows SUPER_ADMIN to assign any role", () => {
    expect(canAssignRole("SUPER_ADMIN", "SUPER_ADMIN")).toBe(true);
    expect(canAssignRole("SUPER_ADMIN", "ADMIN")).toBe(true);
    expect(canAssignRole("SUPER_ADMIN", "SELLER")).toBe(true);
  });

  it("forbids ADMIN from granting ADMIN or SUPER_ADMIN", () => {
    expect(canAssignRole("ADMIN", "SUPER_ADMIN")).toBe(false);
    expect(canAssignRole("ADMIN", "ADMIN")).toBe(false);
  });

  it("allows ADMIN to grant non-admin and support roles", () => {
    expect(canAssignRole("ADMIN", "SUPPORT_AGENT")).toBe(true);
    expect(canAssignRole("ADMIN", "SELLER")).toBe(true);
    expect(canAssignRole("ADMIN", "CARRIER_OPERATOR")).toBe(true);
  });

  it("forbids SUPPORT_AGENT from assigning any role", () => {
    expect(canAssignRole("SUPPORT_AGENT", "BUYER")).toBe(false);
    expect(canAssignRole("SUPPORT_AGENT", "SUPPORT_AGENT")).toBe(false);
    expect(canAssignRole("SUPPORT_AGENT", "SELLER")).toBe(false);
  });

  it("never assigns the wildcard by accident", () => {
    // A non-super-admin must never hold a super-admin-only permission.
    expect(ROLE_PERMISSIONS.ADMIN.has("admin.users.manage")).toBe(false);
    expect(ROLE_PERMISSIONS.SUPPORT_AGENT.has("admin.users.manage")).toBe(false);
  });
});
