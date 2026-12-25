# SALLATIX — PHASE 6A REPORT (Environment Validation & Foundation Hardening)

**Date:** 2026-11-10
**Scope:** runtime environment validation with Zod; documentation update; regression.
**No schema changes, no migrations, no DB writes, no bootstrap/registration, no deployment, no feature work, no dependency upgrades (Zod added as a new pinned dependency).**

## 1. Environment audit

| Variable | Consumed? | Notes |
| --- | --- | --- |
| `DATABASE_URL` | ✅ Prisma `url` | Pooled runtime connection. Required. |
| `DATABASE_URL_UNPOOLED` | ✅ Prisma `directUrl` | Direct connection, **migrations only**. Optional at runtime. |
| `SESSION_SECRET` | ✅ `session-cookie.ts`, `authorize.ts` | HMAC session-signing key. Required. |
| `NODE_ENV` | ✅ `session-cookie.ts`, `db.ts` | Auto-set by Next.js. |
| `ADMIN_EMAIL`/`ADMIN_PASSWORD`/`ADMIN_NAME` | ✅ `scripts/bootstrap-admin.ts` | One-time bootstrap only. |
| `APP_URL`, `APP_ENV`, `UPLOAD_MAX_BYTES`, `CARRIER_MOCK_ENABLED`, `R2_*`, `SMTP_*`, `AI_*`, `DIGYLOG_*`, `PAYMENT_*`, `ANALYTICS_ENABLED`, `ALLOWED_ORIGINS` | ❌ documented, unused in source | Future features. |

- **Server-only (must never reach a client bundle):** `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `SESSION_SECRET`, `ADMIN_*`.
- **Finding:** `.env`/`.env.local` store connection strings with **surrounding double quotes** (written by `neon env pull`). dotenv/Next.js/Prisma strip them; the validator strips them defensively.

## 2. Validation design

- New module `src/lib/env.ts` (Zod):
  - `DATABASE_URL` — required, PostgreSQL scheme check (`postgresql://`/`postgres://`, quote-tolerant).
  - `DATABASE_URL_UNPOOLED` — optional (runtime), same scheme check when present.
  - `SESSION_SECRET` — required, minimum 32 characters.
  - `getServerEnv()` — cached; throws `Invalid server environment: <var>: <rule>` (names only, **never values**).
- Integrated at the two real server-side boundaries:
  - `src/lib/db.ts` — validates at Prisma initialization.
  - `src/lib/auth/session-cookie.ts` — validates `SESSION_SECRET` strength at session issuance.
  - `authorize.ts` keeps its fail-closed behavior (returns `null`, does not throw).

## 3. Files changed

- `src/lib/env.ts` — **new** (Zod validation module).
- `src/lib/db.ts` — import + call `getServerEnv()` at init.
- `src/lib/auth/session-cookie.ts` — `getSessionSecret()` now uses `getServerEnv().SESSION_SECRET`.
- `docs/ENVIRONMENT.md` — corrected required/optional statuses; documented validation; added `DATABASE_URL_UNPOOLED` and `NODE_ENV`.
- `package.json` / `package-lock.json` — added `"zod": "4.6.7"` (exact pin; already present transitively via `eslint-config-next`).

## 4. Tests and build results — PASS

- `npx prisma validate` → **valid**.
- `npm run typecheck` → **exit 0**.
- `npm test` → **89 passed / 11 files / 0 failures**.
- `npm run build` → **success** (compiled 5.5s, TypeScript clean 11.3s, 27/27 static pages).
- Runtime check: dev server `GET /products` → **200** (exercises `db.ts` → `getServerEnv()`); `GET /` → 200.
- `getServerEnv()` negative check (SESSION_SECRET removed) → throws `Invalid server environment: … SESSION_SECRET: Invalid input…` with no secret value.

## 5. Security findings — PASS

- Validation error messages name variables and rules only — **never values/secrets**.
- `src/lib/env.ts` is server-only; it is not imported by any client component.
- Zod added as a pinned direct dependency (no version drift); no other dependency changed.
- `.env`/`.env.local`/`.neon` remain git-ignored; only `.env.example` (placeholders) is tracked.

## 6. Remaining environment gaps

- `APP_URL`/`APP_ENV` remain documented-but-unused (no source consumer yet; future features will consume them).
- Integration tests still require an isolated test database (unchanged; out of scope).
- Prior hardening items remain open: `scrypt` cost `N=16384`, DB-level `REVOKE` on `audit_logs`, stateless-session revocation.
- `.env` values are quoted (harmless; dotenv/Next.js/Prisma strip them).

## 7. Recommended next phase

1. Optionally run `npm run lint` as a final foundation check.
2. Proceed to the next master-plan milestone (e.g., i18n/RTL foundation, or marketplace feature work), per the approved roadmap.

**Status: STOPPED.** No DB writes, no migrations, no bootstrap, no deployment, no feature development.
