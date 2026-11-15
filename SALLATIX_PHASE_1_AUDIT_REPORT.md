# SALLATIX — PHASE 1 AUDIT REPORT

**Date:** 2026-11-10
**Scope:** dependency installation, Neon database validation, Prisma inspection, foundation verification (read-only / non-destructive).
**No migrations applied. No database objects created/altered/deleted. No packages upgraded. No features implemented.**

---

## 1. Dependency installation result

- Command: `npm ci` — **SUCCESS**.
- Result: `added 421 packages, and audited 422 packages in 4m`.
- Versions unchanged and pinned by `package-lock.json` (Prisma 6.19.3, Next 16.4.2, React 19.3.1, TypeScript 5.9.3, Vitest 5.0.5, Tailwind 4.3.3). No upgrades performed.
- `package.json` and `package-lock.json` are consistent (name/version/deps match, `lockfileVersion: 3`).
- `npm audit`: **10 vulnerabilities (7 moderate, 3 high)** — reported, NOT fixed (fixing would require version upgrades, which are out of scope).
- npm 11 `allow-scripts` **blocked 5 postinstall scripts** (`@prisma/client`, `@prisma/engines`, `prisma`, `esbuild`, `unrs-resolver`). Verified this did **not** break the toolchain: Prisma CLI works, `prisma generate` succeeded, and Vitest/esbuild ran successfully.

## 2. Git status

- **Before (phase start):** ` M .gitignore` (adds `.neon`, from the prior Neon setup) and `?? SALLATIX_MASTER_EXECUTION_PLAN.md`. HEAD = `ecae731` (`ecae731c135c56c9f5d4f0e490a716c14dd31547`).
- **After `npm ci`:** **unchanged**. `npm ci` modified no tracked files. `git diff --stat HEAD` = `.gitignore | 1 +` only.
- No history rewrite, no reset, no force-push. `.env`, `.env.local`, `.neon` all confirmed git-ignored.

## 3. Prisma configuration findings

- Installed Prisma version: **6.19.3** (CLI and `@prisma/client`).
- Generator: `prisma-client-js` (classic).
- Datasource (current, `prisma/schema.prisma`):
  ```prisma
  datasource db {
    provider = "postgresql"
    url      = env("DATABASE_URL")
  }
  ```
  → **No `directUrl` is configured.** Migrations and runtime both currently use `DATABASE_URL` (the pooled URL).
- `prisma/migrations/migration_lock.toml`: `provider = "postgresql"`.
- Migration files: exactly one — `20261021094603_init/migration.sql` (34,535 bytes; full schema DDL).
- Scripts: `db:generate`, `db:migrate` (migrate dev), `db:deploy` (migrate deploy), `db:seed`, `db:validate`.

## 4. Neon connection verification (secrets not exposed)

| Check | Result |
| --- | --- |
| `DATABASE_URL` present (`.env` and `.env.local`) | ✅ |
| `DATABASE_URL_UNPOOLED` present | ✅ |
| Pooled URL used for runtime | ✅ `…-pooler.c-8.eu-central-1.aws.neon.tech` |
| Direct URL available for migrations | ✅ non-pooler endpoint |
| Same project for both URLs | ✅ (host base identical after removing `-pooler`) |
| Database name | `neondb` |
| Region | `eu-central-1` (Frankfurt, `aws-eu-central-1`) |
| SSL | `sslmode=require` on both URLs |
| `.env` / `.env.local` excluded from Git | ✅ `git check-ignore` confirms |
| `.env.example` placeholders only | ✅ (`postgresql://sallatix:sallatix@localhost:5432/sallatix`) |

Connectivity was proven by `prisma migrate status`, which connected to the pooled endpoint and read migration state successfully.

## 5. Migration status

`prisma migrate status` (read-only) result:

- Datasource: PostgreSQL database `neondb`, schema `public` at `ep-<redacted>-pooler.c-8.eu-central-1.aws.neon.tech`.
- `1 migration found in prisma/migrations`.
- **`20261021094603_init` has not yet been applied.**
- `neondb` is **empty** (no tables, no `_prisma_migrations` table). Clean slate.

## 6. Test results

- **Unit tests** (`npm test` = `vitest run`, no database): **89 passed, 11 files, 0 failures** (2.57s).
- **Integration tests** (`npm run test:integration`): **7 files / 30 tests — NOT RUN**.
  - Reason: `vitest.integration.config.ts` hardcodes `DATABASE_URL=postgresql://sallatix:sallatix@localhost:5432/sallatix_test` (a local PostgreSQL that is not running). They also create/delete data.
  - Running them against Neon would require creating a separate Neon dev branch, applying migrations, and mutating data — all prohibited in this phase.

## 7. Problems discovered

1. **Prisma datasource lacks `directUrl`.** Migrations would use the pooled PgBouncer connection, risky for `migrate deploy` (DDL over transaction-mode PgBouncer). Read-only `migrate status` worked, but deployment should use the direct URL.
2. **npm 11 `allow-scripts` blocked Prisma/esbuild postinstalls.** Functionally non-blocking (verified), but a fresh `npm ci` may require an explicit `npm run db:generate`.
3. **npm audit: 10 vulnerabilities (7 moderate, 3 high).** Deferred — remediation requires upgrades.
4. **Integration tests hardwired to local Postgres**; not portable to Neon without config change + a dedicated branch.
5. **Uncommitted working-tree changes** from the Neon setup (`.gitignore` +1) plus the untracked master plan and this report.

## 8. Minimal proposed fixes (require approval — NOT applied)

1. Add `directUrl` so migrations use the direct connection:
   ```prisma
   datasource db {
     provider  = "postgresql"
     url       = env("DATABASE_URL")            // pooled — Prisma Client runtime
     directUrl = env("DATABASE_URL_UNPOOLED")   // direct — migrations/introspection
   }
   ```
2. Document that a fresh install needs `npm run db:generate` (or approve the `@prisma/*` postinstall scripts via `npm approve-scripts`).
3. (Later) Review the 10 npm-audit findings with explicit version-upgrade approval.
4. (Later, for integration tests) Create a dedicated Neon dev branch and inject its URL via a `TEST_DATABASE_URL`-style env override.

## 9. Is the database ready for migration deployment?

**Technically yes, but not yet performed (awaiting approval).** Connectivity is verified, `neondb` is empty and clean, and the single `20261021094603_init` migration is valid and pending. Recommended order before deploying: (a) apply fix #1 (`directUrl`), then (b) `prisma migrate deploy`.

## 10. Recommended next phase

1. Apply the one-line `directUrl` schema change (approval required).
2. Run `prisma migrate deploy` against the Neon production branch (approval required).
3. Optionally seed clearly-marked development data, then smoke-test the app runtime.

**Status: STOPPED.** No migrations applied, no DB contents modified, no modules refactored, no features implemented, no packages upgraded, no deployment performed.

