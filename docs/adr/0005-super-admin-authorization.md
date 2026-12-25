# ADR-0005: Super Admin authorization model (server-side, least privilege)

- **Status:** Accepted
- **Date:** 2026-10-21

## Context

The platform requires a Super Admin Control Center that is logically and
securely separated from buyer and merchant areas. Public registration must
never grant administrative privileges, and a client-supplied role must never be
trusted.

## Decision

- Authorize using a **code-defined permission matrix** over three admin roles:
  `SUPER_ADMIN`, `ADMIN`, `SUPPORT_AGENT` (`src/lib/auth/permissions.ts`).
- The user's role is stored in `users.role` and **reloaded from the database on
  every request**; the HMAC-signed session token carries only the user id.
- Enforce server-side on every admin page via `guardAdminPage(permission)`.
- Guard role changes with `canAssignRole(actor, target)` to prevent privilege
  escalation (only SUPER_ADMIN can grant ADMIN/SUPER_ADMIN).
- Bootstrap the initial owner via a standalone, server-side script
  (`scripts/bootstrap-admin.ts`) using scrypt password hashing.
- Append-only audit via `writeAuditLog` (create-only in code; DB-level
  REVOKE documented for defense in depth).

## Consequences

- No new auth framework dependency; the model is small, explicit, and unit
  tested.
- Fails closed: any session or database error yields "unauthenticated".
- Fine-grained permissions can be extended without schema changes.
- A full login flow (issue/verify session, account verification) remains a
  separate slice that builds on these primitives.
