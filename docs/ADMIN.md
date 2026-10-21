# Super Admin Control Center

Route: `/admin` — logically and securely separated from buyer and merchant areas.

## Access model

- Roles: `SUPER_ADMIN` (owner, all permissions) > `ADMIN` (operations) >
  `SUPPORT_AGENT` (least privilege: read-mostly + ticket management).
- Permissions are granular and defined in `src/lib/auth/permissions.ts`.
- The role is **always reloaded from the database server-side** for every
  request; the session token carries only the user id. A client-supplied role
  or permission is never trusted.
- Every admin page calls `guardAdminPage(permission?)` (see
  `src/lib/auth/page-guard.ts`) before rendering. Navigation links are hidden
  purely for UX — hiding a link is never a security control.
- `canAssignRole(actor, target)` prevents privilege escalation: only
  `SUPER_ADMIN` can grant `ADMIN`/`SUPER_ADMIN`; `ADMIN` can grant only
  non-admin roles and `SUPPORT_AGENT`; `SUPPORT_AGENT` can grant nothing.

## Bootstrapping the owner account

Server-side only — never a public route:

```bash
# set ADMIN_EMAIL, ADMIN_PASSWORD (>=12 chars, letter + digit), ADMIN_NAME
npm run admin:bootstrap
```

The script (`scripts/bootstrap-admin.ts`) hashes the password with scrypt,
upserts the `SUPER_ADMIN` user, and writes an `ADMIN_BOOTSTRAP` audit record.
It refuses weak passwords and never logs the password.

## Session model

- `src/lib/auth/session.ts` — HMAC-SHA256 signed, base64url tokens
  (`<payload>.<signature>`). Payload = `{ sub, sid, iat, exp }` (no role).
- `src/lib/auth/password.ts` — scrypt password hashing/verification.
- `src/lib/auth/authorize.ts` — `getAuthContext()` (fails closed on any error).
- `src/lib/auth/audit.ts` — append-only audit writer (only ever `create`s).

## Audit

`audit_logs` is append-only through application code. For defense in depth,
revoke UPDATE/DELETE on the table (see below) so no database client can
silently rewrite history:

```sql
-- run against the production database after migrating
REVOKE UPDATE, DELETE ON audit_logs FROM PUBLIC;
```

## Data honesty

- Dashboard metrics are computed from real `count()` queries only.
- When the database or a connected source is unavailable, pages render an
  explicit "Data source not connected" state — never fabricated values.
- Demo data (seed) is namespaced (`demo.sallatix.local`, `DEMO` prefix) and
  must never be presented as real commercial data.

## Modules (all permission-gated)

Dashboard · Users & Merchants · Catalog & Categories · Orders · Logistics &
Carriers · Returns & Disputes · COD Settlements · Payments · AI Agents · SEO &
Analytics · Notifications & Support · Settings & Localization · Security &
Audit · Integrations & Jobs · Reports & Exports.

## Status

Architecture, navigation, authorization model, bootstrap, and read-only data
access for all modules are implemented. Write/mutation workflows (role change,
moderation approve/reject, dispute resolution, settlement reconciliation,
exports) and their server actions are the next increment; the permission model
already gates them.
