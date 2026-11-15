# SALLATIX — PHASE 6C: NEON DEVELOPMENT BRANCH (Step 1)

**Date:** 2026-11-15
**Scope:** create an isolated Neon `dev` branch from `production` + configure separate local dev env vars.
**No migrations, no source changes, no deploy, no push. No secrets exposed.**

## 1. Pre-flight verification

- Project: `sallatix` (`purple-unit-34384682`), org `org-solitary-rain-13332058`, Postgres 18, region `aws-eu-central-1`.
- Branches before: only **`production`** (`br-tiny-cherry-bafo4048`, ready). No `dev` branch existed.
- `.neon` context confirmed: project `purple-unit-34384682`, branch `production`.

## 2. Branch creation — SUCCESS

- Created branch **`dev`** from `production` (default parent).
- Branch ID: `br-square-forest-bakqzwd9` — state **ready** (read-write compute).
- Command: `neon branches create --project-id purple-unit-34384682 --name dev --no-secrets` (credentials omitted from output).

## 3. Development connection configuration

- Pulled **only** `DATABASE_URL` and `DATABASE_URL_UNPOOLED` (dev branch values) into a **new, separate, git-ignored** file:
  `C:\Users\aissa\sallatix\.env.development.local`
- Command: `neon env pull … --branch dev --file .env.development.local --env DATABASE_URL --env DATABASE_URL_UNPOOLED`
- **Production `.env` and `.env.local` were not touched** (their keys unchanged; `.env.local` still holds `SESSION_SECRET`, Neon vars, etc.).
- `.env.development.local` is excluded by Git (`git check-ignore` confirms).

## 4. Verification (read-only)

| Check | Result |
| --- | --- |
| Dev endpoint differs from production | ✅ true (separate compute) |
| Dev schema — public tables | ✅ 38 |
| Dev schema — `_prisma_migrations` | ✅ 1 (migration history copied from production) |
| Production public tables | ✅ 38 (unchanged) |
| Production users | 2 (1 Super Admin + 1 from earlier registration testing — unchanged by this step) |

## 5. Production integrity

- The `production` branch was **not modified** — only a new sibling branch was created.
- No migrations, no `db push`, no data writes were performed anywhere.

## 6. Notes

- An unrelated, **uncommitted** local change exists: `src/app/icon.png` (your favicon edit) — left untouched, not part of this step.
- The audit deliverable `SALLATIX_CART_ARCHITECTURE_AUDIT.md` remains untracked (documentation only).

## 7. Next step (awaiting approval)

With the `dev` branch ready, the next step is the **additive cart schema migration** (Cart, CartItem, OrderGroup, `Order.groupId`) applied against **dev only**, then cart logic/UI.

**Status: STOPPED.**
