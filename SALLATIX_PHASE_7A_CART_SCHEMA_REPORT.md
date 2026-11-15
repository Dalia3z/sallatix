# SALLATIX — PHASE 7A: ADDITIVE CART DATABASE SCHEMA

**Date:** 2026-11-15
**Scope:** additive schema (Cart, CartItem, OrderGroup, Order.groupId) migrated to Neon **dev** only.
**No production changes. No cart logic/UI. No commit/push/deploy. No secrets exposed.**

## 1. Preflight verification — PASS

- `.env.development.local` `DATABASE_URL` resolves to the **dev** compute (`…-damp-hall-…`), **not** production (`…-young-hat-…`); dev ≠ prod.
- Migration target confirmed as **dev**: database `neondb`, 38 tables, migration history `20261021094603_init` (1 migration).
- `prisma migrate deploy` ran against `…-damp-hall-….neon.tech` (dev).

## 2. Exact schema changes (additive)

Added to `prisma/schema.prisma`:
- **`enum OrderGroupStatus`** — `PENDING`, `PARTIALLY_FULFILLED`, `FULFILLED`, `CANCELLED`.
- **`model OrderGroup`** — `buyerId` (Restrict), `currency`, `idempotencyKey` (unique), `shippingAddressId` (SetNull), `subtotalMinor`/`deliveryTotalMinor`/`totalMinor` (default 0), `status`, timestamps; relation `orders Order[]`.
- **`model Cart`** — `userId` (unique, nullable) → `User` (Cascade), `anonymousId` (unique, nullable), timestamps; relation `items CartItem[]`.
- **`model CartItem`** — `cartId` (Cascade), `productId` (Cascade), `variantId` (Cascade, nullable), `quantity`; unique `[cartId, productId, variantId]`.
- **`Order`** — added nullable `groupId` + relation `group OrderGroup?` (SetNull) + index.
- Reverse relations added to `User` (`carts`, `orderGroups`), `Address` (`orderGroups`), `Product`/`ProductVariant` (`cartItems`).

## 3. Migration SQL summary

Migration `20261115163715_add_cart_and_order_group/migration.sql` contains **only additive statements**:
- `CREATE TYPE "OrderGroupStatus" AS ENUM (…)`
- `ALTER TABLE "orders" ADD COLUMN "groupId" TEXT`
- `CREATE TABLE "order_groups"`, `"carts"`, `"cart_items"`
- `CREATE [UNIQUE] INDEX …` (idempotencyKey, buyerId, status, cart userId/anonymousId, cartItem cartId/productId/composite, orders groupId)
- `ADD CONSTRAINT … FOREIGN KEY …` (RESTRICT on buyer; SET NULL on address/group; CASCADE on cart/user/product/variant)

**No `DROP`, `TRUNCATE`, destructive `ALTER`, or data deletion.**

## 4. Dev branch verification — PASS

| Check | Result |
| --- | --- |
| Public tables | 41 (38 + 3 new) |
| `carts` present | ✅ |
| `cart_items` present | ✅ |
| `order_groups` present | ✅ |
| `orders.groupId` column | ✅ |
| Migration history | 2 (`init` + `add_cart_and_order_group`) |
| `prisma migrate deploy` | "All migrations have been successfully applied" |
| `prisma validate` | valid |
| `prisma generate` | client v6.19.3 regenerated |

## 5. Production safety — PASS

| Check | Result |
| --- | --- |
| Public tables | 38 (unchanged) |
| `carts` / `cart_items` / `order_groups` | ❌ absent (unchanged) |
| `orders.groupId` column | ❌ absent (unchanged) |
| Migration history | 1 (`init` only) |
| Data | untouched (no writes to production) |

## 6. Test results

- `npx prisma validate` → valid.
- `npx prisma generate` → success (v6.19.3).
- `npm run typecheck` → exit 0.
- `npm test` → **89 passed / 11 files / 0 failures**.

## 7. Limitations / follow-up

- `cart_items` unique `[cartId, productId, variantId]` does **not** fully dedupe when `variantId` is NULL (Postgres treats NULLs as distinct). The cart service will use find-then-update logic to handle this in the next milestone.
- `prisma/migrations/migration_lock.toml` shows a line-ending-only diff (content unchanged: `provider = "postgresql"`).
- No cart logic/UI/checkout implemented yet — this milestone is schema-only.

## Next step (awaiting approval)

Cart domain + server actions (add/update/remove/clear, guest & authenticated, merge), then cart UI + multi-seller checkout.

**Status: STOPPED.**
