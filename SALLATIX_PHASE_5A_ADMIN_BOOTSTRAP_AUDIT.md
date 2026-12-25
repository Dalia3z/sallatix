# SALLATIX — PHASE 5A ADMIN BOOTSTRAP SECURITY FORENSIC AUDIT

**Date:** 2026-11-10
**Scope:** read-only security audit of `admin:bootstrap` and the first-admin creation pathway.
**No database writes. No bootstrap execution. No source/schema changes. No account creation. No secrets exposed.**

## 1. Executive summary

The first-admin creation path is a **standalone, server-side CLI script** (`scripts/bootstrap-admin.ts`, run via `npm run admin:bootstrap`) that reads `ADMIN_EMAIL`/`ADMIN_PASSWORD`/`ADMIN_NAME` from the environment, hashes the password with scrypt, upserts a single `SUPER_ADMIN` user, and writes one `ADMIN_BOOTSTRAP` audit record. It is **not** reachable over HTTP (there are no API route handlers and no `middleware.ts` in the app). Public registration hardcodes `role: "BUYER"` and can never grant admin roles. Authorization is server-side, fail-closed, and reloads the role from the database on every request.

**No Critical, High, or Medium findings.** Several Low/Informational hardening items exist (see §11). Verdict: **SAFE TO BOOTSTRAP.**

## 2. Bootstrap implementation architecture

- `package.json` → script `admin:bootstrap` = `tsx scripts/bootstrap-admin.ts` (line 26).
- `scripts/bootstrap-admin.ts` — standalone Node script; **not imported by any application code** (no `import …bootstrap-admin` anywhere).
- It self-loads `.env` via `process.loadEnvFile()` (Node ≥ 20.12) when available, then instantiates a raw `PrismaClient`.
- It is **environment-driven** (no CLI args, no interactive prompts).

## 3. Exact command and entry point

- Command: `npm run admin:bootstrap` (from project root, server-side only).
- Entry point: `scripts/bootstrap-admin.ts` → `main()`.
- Required env vars: `ADMIN_EMAIL` (must contain `@`), `ADMIN_PASSWORD` (≥ 12 chars, one letter + one digit).
- Optional env var: `ADMIN_NAME` (defaults to `"Sallatix Owner"`).
- Expected output (on success): `Bootstrap complete. Owner account: <email> (role: SUPER_ADMIN).` plus a "rotate this password after first use" reminder. **The password is never printed.**
- On failure: `Bootstrap failed: <reason>` and `process.exit(1)`.

## 4. Full bootstrap database-write inventory

Exactly **two** database operations in `main()`:

1. `prisma.user.upsert` (lines 57–68) — `where: { email }`:
   - **create**: `{ email, name, role: "SUPER_ADMIN", passwordHash, status: "ACTIVE", locale: "ar" }`
   - **update**: `{ role: "SUPER_ADMIN", passwordHash, status: "ACTIVE" }`
   - ⇒ one INSERT **or** one UPDATE of the `users` row.
2. `prisma.auditLog.create` (lines 70–78) — one INSERT with `action: "ADMIN_BOOTSTRAP"`, `entityType: "User"`, `metadata: { email }`.

No session/token creation, no merchant/product/order writes, no external side effects, no network calls other than the DB.

## 5. First-admin authorization model

- The script assigns `role: "SUPER_ADMIN"` directly and unconditionally — it is the **only** code path that grants `SUPER_ADMIN` outside the (not-yet-implemented) role-assignment mutation.
- Public registration (`registerAction`, `src/lib/auth/auth-actions.ts` line 87) hardcodes `role: "BUYER"`; it cannot self-assign any admin role. **VERIFIED.**
- `canAssignRole()` (`permissions.ts` lines 139–156) prevents privilege escalation: only `SUPER_ADMIN` may grant `ADMIN`/`SUPER_ADMIN`.
- The script is reachable only by an operator with server shell access who can set `ADMIN_*` env vars — it is not an HTTP surface.

## 6. Duplicate-admin prevention

- `users.email` is `@unique` (Prisma schema) → a second row with the same email is impossible; the `upsert` update branch overwrites that row instead.
- **No constraint limits the *number* of `SUPER_ADMIN` accounts.** Running bootstrap with a *different* email creates a second `SUPER_ADMIN`. This requires shell access + env, so it is not an independent attack surface, but there is no "one-time" guard.
- Re-running with an existing email effectively performs password rotation (and resets `status` to `ACTIVE`) — a deliberate recovery property, but not a "one-time initialization" condition.

## 7. Race-condition and transaction analysis

- The `upsert` on `where: { email }` is atomic (Prisma maps it to `INSERT … ON CONFLICT` against the unique `email` index). Concurrent runs with the **same** email converge to one row without duplication.
- Concurrent runs with **different** emails each create a separate `SUPER_ADMIN` (not a race; two admins by design of the script).
- The `upsert` and the `auditLog.create` are **two separate, non-transactional operations**. If the audit insert fails after a successful upsert, the user is still created but the audit record is missing. **LOW.**

## 8. Password and session security findings

- **Hashing:** Node `scrypt` — `N=16384, r=8, p=1`, 32-byte key, 16-byte random salt (`password.ts` lines 20–25, 45–53). Self-describing format `scrypt$N=16384,r=8,p=1$<salt>$<key>`. Passwords stored **only** as hashes; never plaintext/logged. `verifyPassword` uses `timingSafeEqual`.
  - `N=16384` is below OWASP's recommended scrypt minimum (N ≥ 2^17); the self-describing format allows raising later. **LOW.**
- **Password policy:** `passwordIssues()` requires ≥ 12 chars, ≥ 1 letter, ≥ 1 digit (`password.ts` lines 75–80). No insecure default password — the script fails closed if `ADMIN_PASSWORD` is missing/weak.
- **Hash exposure:** `passwordHash` is never selected into a client-facing response; only `authenticate()` (server-side) reads it.
- **SESSION_SECRET:** no fallback — `createSession()` throws if unset (`session-cookie.ts` 21–27); `getAuthContext()` returns `null` if unset (`authorize.ts` 30–31). A real 64-char secret is in git-ignored `.env.local`.
- **Sessions:** HMAC-SHA256 signed, base64url tokens; payload `{ sub, sid, iat, exp }` — **no role** (`session.ts`). Verification checks expiry and uses `timingSafeEqual`.
- **Cookie:** HttpOnly, `Secure` in production, `SameSite=Lax`, `Path=/`, 7-day expiry (`session-cookie.ts` 36–42).
- **Role resolution:** `getAuthContext()` reloads `role` + `status` from the DB each request and rejects non-`ACTIVE` users — role changes take effect immediately without trusting a stale token role (`authorize.ts` 51–55).
- **Revocation:** stateless → no server-side revocation (logout clears cookie; tokens live up to 7 days). Documented deferred. **LOW.**

## 9. Admin API and route protection

- **No `route.ts` API handlers and no `middleware.ts` exist.** There is no HTTP-accessible admin API or bootstrap endpoint.
- `/admin` and sub-routes render through `admin/layout.tsx`, which calls `getAuthContext()` + `isAdminRole()`; unauthenticated → `UnauthorizedState("Authentication required")`, non-admin → "Access denied". Verified at runtime in Phase 3.
- Per-page `guardAdminPage(permission?)` (`page-guard.ts`) is the server-side check; nav links are hidden only for UX.
- Admin mutation workflows are **not yet implemented** (`docs/ADMIN.md` §Status); the permission matrix already gates them.
- `audit_logs` is append-only through app code (`audit.ts` only `create`s); DB-level `REVOKE UPDATE, DELETE` is documented but **not yet applied**.

## 10. Production execution risks

| Risk | Likelihood | Impact | Notes |
| --- | --- | --- | --- |
| Credential leak via shell history | Low | High | Script reads env vars (not argv) so the process list never shows the password; avoid `export ADMIN_PASSWORD=…` in interactive shells (use `.env.local` or inline env). |
| Accidental repeated run | Low | Medium | Same email = password rotation (harmless); different email = second SUPER_ADMIN (requires shell access). |
| Audit insert failure leaves user un-audited | Low | Low | Non-transactional audit write. |
| `scrypt` cost below OWASP minimum | Low | Low | Self-describing hash allows raising later. |
| No DB-level append-only enforcement on `audit_logs` | Low | Low | Documented hardening step not yet applied. |
| `ADMIN_EMAIL` printed in success output | Low | Info | Email only; password never printed. |

## 11. Security findings ranked

- **Critical:** none.
- **High:** none.
- **Medium:** none.
- **Low:**
  1. Bootstrap not strictly "one-time" — can create multiple SUPER_ADMINs or reset an existing account's role/password (requires server shell access).
  2. No DB constraint limiting the number of SUPER_ADMIN rows.
  3. `scrypt` `N=16384` below OWASP's recommended minimum.
  4. `auditLog.create` not transactional with the user `upsert`.
  5. No server-side session revocation (stateless, 7-day TTL).
  6. DB-level `REVOKE UPDATE, DELETE ON audit_logs` documented but not applied.
- **Informational:**
  1. `AssignableRole` includes `"CARRIER_OPERATOR"` which is absent from the Prisma `UserRole` enum (no role-assignment mutation exists yet to exercise it).
  2. `ADMIN_NAME` defaults to `"Sallatix Owner"` (non-secret).
  3. Success message logs the admin email (not the password).

## 12. Verified facts vs inferred behavior

- **VERIFIED (source + runtime):** CLI-only entry point; no HTTP bootstrap surface; scrypt hashing with salt; password policy; no insecure default credentials; register hardcodes BUYER role; role reloaded from DB each request; fail-closed `getAuthContext`; cookie flags; upsert on unique email.
- **VERIFIED (read-only DB):** current DB has `users=0, superAdmins=0, admins=0, auditLogs=0` (empty; no admin has ever been created).
- **INFERRED:** upsert atomicity/concurrency (from Prisma semantics + unique index); script not run-time exercised.
- **NOT TESTED (safety):** actual bootstrap execution, login/session issuance with real credentials, admin mutation workflows (not implemented).

## 13. Exact source references

- `package.json:26` — `"admin:bootstrap": "tsx scripts/bootstrap-admin.ts"`.
- `scripts/bootstrap-admin.ts:40–42` env reads; `44–53` validation; `55` hash; `57–68` upsert; `70–78` audit; `80–83` output.
- `src/lib/auth/password.ts:20–25` scrypt params; `45–53` hash; `55–69` verify; `75–80` policy.
- `src/lib/auth/session.ts:18` cookie name; `38–46` sign; `48–78` verify.
- `src/lib/auth/session-cookie.ts:21–27` secret throw; `36–42` cookie flags.
- `src/lib/auth/authorize.ts:30–31` secret; `39–61` getAuthContext; `69–77` requireAdminPermission.
- `src/lib/auth/permissions.ts:12–18` roles; `57–61` SUPER_ADMIN_ONLY; `90–94` matrix; `139–156` canAssignRole.
- `src/lib/auth/auth-actions.ts:87` register → `role: "BUYER"`.
- `prisma/schema.prisma` — `UserRole` enum (`BUYER…SUPER_ADMIN`); `User.email @unique`, `role @default(BUYER)`.
- `prisma/migrations/20261021094603_init/migration.sql:2` — `UserRole` enum.

## 14. Files modified

**None.** Only a temporary read-only script (`_phase5a_check.mjs`) was created and removed. Git working tree unchanged.

## 15. Verdict

**SAFE TO BOOTSTRAP.**

No Critical/High/Medium findings. The pathway is CLI-only (no HTTP surface), fail-closed, scrypt-hashed, and RBAC-protected. Residual LOW items are hardening opportunities, not blockers, and are consistent with the project's documented deferred work.

## 16. Recommended next phase

Proceed (with explicit approval) to **PHASE 5B** — create the single owner account via `npm run admin:bootstrap` with a strong `ADMIN_PASSWORD`, then perform an authenticated smoke test (login → `/admin`), followed by an audit-log verification. Consider applying the documented `REVOKE UPDATE, DELETE ON audit_logs` hardening and scheduling a later scrypt cost raise.

## 17. Pre-bootstrap checklist (for Phase 5B)

1. Set `ADMIN_EMAIL` and a strong `ADMIN_PASSWORD` (≥ 12 chars, letter + digit) in git-ignored `.env.local` (or inline env) — never committed, never in shell history.
2. Confirm `DATABASE_URL`/`DATABASE_URL_UNPOOLED` and `SESSION_SECRET` are present in `.env`/`.env.local`.
3. Confirm target is the intended Neon `production` branch / `neondb` (read-only).
4. Run `npm run admin:bootstrap` exactly once.
5. Verify output reports the expected email and that no password is printed.
6. Verify with a read-only query that `users` = 1 SUPER_ADMIN and `audit_logs` has one `ADMIN_BOOTSTRAP` record.
7. Rotate the password after first use (per the script's own reminder).

**Status: STOPPED.** No bootstrap executed, no admin created, no writes, no source/schema changes, no deployment.


