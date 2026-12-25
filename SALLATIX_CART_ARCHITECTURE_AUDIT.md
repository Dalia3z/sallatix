# SALLATIX — SHOPPING CART & COMPLETE BUYER CHECKOUT: ARCHITECTURE AUDIT

**Date:** 2026-11-15
**Scope:** READ-ONLY audit + design for the cart & multi-seller checkout milestone.
**No source changes, no migrations, no database writes, no deploy, no push.**

---

## 1. Existing functionality verified

### Data model (Prisma)
- **`Order`** is **single-seller**: `merchantId` (one per order), `shippingAddressId` (one address), `deliveryFeeMinor` (one fee), `subtotalMinor`/`discountMinor`/`totalMinor`, `status` (`OrderState`), `paymentState`, `paymentMethod`, `idempotencyKey` (unique), 1:1 `shipment`, 1:1 `payment`, 1:1 `settlement`.
- **`OrderItem`** — snapshot fields (`nameSnapshot`, `skuSnapshot`, `unitPriceMinor`, `currency`, `quantity`, `lineTotalMinor`), FK `productId` (Restrict).
- **`OrderEvent`** — immutable history (`type`, `previousState`, `newState`, `source`, `actorId`, `metadata`, `idempotencyKey`).
- **`Payment`** (1:1 with order) + **`PaymentEvent`** (`verified` flag).
- **`Settlement`** (1:1 with order) — COD amounts (`expected/collected/remitted`, `state`, `discrepancy`).
- **`InventoryItem`** — `onHand`, `reserved`, `lowStockThreshold`; available = `onHand - reserved`. Unique `[productId, variantId]`.
- **`InventoryMovement`** — auditable ledger.
- **No `Cart`, `CartItem`, or `OrderGroup` model exists.**

### "Buy Now" checkout flow (existing)
- `products/[slug]` → "Buy now" → `/checkout/[slug]` → `getPublicProductBySlug` → `CheckoutForm` (client).
- `CheckoutForm` collects quantity + shipping (name/phone/address/city) + a **client-generated idempotency key** (`crypto.randomUUID()`).
- `createOrderAction` (server action):
  - Requires **authentication** (`getAuthContext`) — **no guest checkout**.
  - Validates quantity (1–100) and required shipping fields.
  - **Idempotency:** looks up existing order by `idempotencyKey` → redirects if present.
  - In **one transaction:** re-reads the product (PUBLISHED + moderation), computes price **server-side**, creates `Order` + `OrderItem` snapshots + `Address`, and **reserves inventory** (atomic conditional UPDATE).

### Inventory & concurrency
- `reserveInventory` / `releaseInventory` use a **single-statement conditional UPDATE** (`WHERE … AND (onHand - reserved) >= qty` / `>= qty` on release) inside a Prisma transaction → no oversell/double-release. Proven by an existing concurrency integration test.
- `releaseOrderInventory` releases all items of an order (used on cancellation, idempotent).

### Order lifecycle & COD
- `order-state.ts` — explicit state machine (`ALLOWED_TRANSITIONS`), cancellation releases stock.
- COD is modelled (`paymentMethod`, `paymentState`, 1:1 `settlement`); reconciliation UI is **not yet built**.

### Auth & pricing
- scrypt + HMAC signed sessions, role reloaded per request, fail-closed (`getAuthContext`).
- Prices/totals/seller identity always computed server-side — client never supplies a price.

### UI architecture
- Server Components by default; client components only for forms. Shared `<Logo>` exists (`src/components/logo.tsx`); admin UI primitives (`Card`, `StatusBadge`, `DataTable`) are admin-scoped. **No global site header/nav, no cart UI, no category pages, no seller profile page.**

## 2. Missing functionality

- **Cart** (add / update / remove / clear) — no model, no UI, no persistence.
- **Multi-seller checkout** — `Order` is single-seller.
- **Guest cart** — checkout requires auth; no anonymous cart.
- **Per-seller shipping** — only one `deliveryFeeMinor` per order.
- **Global header with cart** (for cart entry point + count).
- (Related, out of scope now but noted): category browsing, seller profiles, i18n/RTL.

## 3. Recommended cart & order architecture

### 3.1 Cart (DB-backed)
- **`Cart`** — `userId` (unique, nullable) for authenticated buyers; `anonymousId` (unique, nullable) for guests (stored in a signed `sallatix_cart` cookie). One active cart per user OR per guest session.
- **`CartItem`** — `cartId`, `productId`, `variantId` (nullable), `quantity`. Unique `[cartId, productId, variantId]`. **No cached price** — price is always re-read from the product at display and checkout.

### 3.2 Guest vs authenticated + merge
- Guests get an anonymous cart (cookie `sallatix_cart` = random id).
- On login/register, **merge**: move guest items into the user's cart (same product+variant → sum quantities), then delete the guest cart. Performed server-side, transactionally.

### 3.3 Multi-seller order architecture (parent + child)
The existing single-seller `Order` becomes the **child** (per-seller) order. Add a parent grouping model:

- **`OrderGroup`** (new, parent): `buyerId`, `currency`, `idempotencyKey` (unique), `shippingAddressId`, aggregate `subtotalMinor`/`deliveryTotalMinor`/`totalMinor`, aggregate `status`, timestamps.
- **`Order`** (existing, child): add nullable `groupId` FK. Each child keeps its own `merchantId`, `subtotalMinor`, `deliveryFeeMinor`, `totalMinor`, `status`, and its own 1:1 `shipment`/`payment`/`settlement` — so each seller is fulfilled, shipped, and COD-settled **independently**.

Result: one buyer checkout → one `OrderGroup` → N child `Order`s (one per distinct seller).

### 3.4 Checkout algorithm (multi-seller)
1. Load the buyer's cart; **re-read every product server-side** (PUBLISHED + APPROVED + current price + available stock). Unavailable/unpublished → reject with a clear message; changed price → use the current price.
2. **Group items by seller**; compute per-seller subtotal + delivery fee; compute group totals.
3. **One transaction:** create `OrderGroup` (idempotency key) + one child `Order` per seller + item snapshots + **reserve inventory per item** (reuse `reserveInventory`).
4. COD on each child order (existing `Payment` + `Settlement` 1:1).
5. Redirect to the order group confirmation.

Idempotency is enforced on `OrderGroup.idempotencyKey` (unique); a duplicate submission returns the existing group.

## 4. Database changes proposed (additive only)

New models:
- `Cart` — `id`, `userId String? @unique`, `anonymousId String? @unique`, `createdAt`, `updatedAt`.
- `CartItem` — `id`, `cartId` (Cascade), `productId` (Restrict), `variantId?`, `quantity Int`, timestamps, `@@unique([cartId, productId, variantId])`.
- `OrderGroup` — `id`, `buyerId`, `currency`, `idempotencyKey @unique`, `shippingAddressId?`, `subtotalMinor`, `deliveryTotalMinor`, `totalMinor`, `status`, timestamps, relation `orders Order[]`, indexes on `buyerId`, `status`.

Modified model:
- `Order` — add `groupId String?` + relation to `OrderGroup` (SetNull), index `[groupId]`. All other fields stay as-is (single-seller child).

No destructive change; one additive migration. Existing single-seller code remains valid (legacy orders keep `groupId = null` or a 1-child group).

## 5. Security & concurrency considerations

- **No oversell:** reuse the existing atomic conditional `reserveInventory` per item inside the single checkout transaction; zero rows returned → reject that line.
- **No duplicate orders:** unique `OrderGroup.idempotencyKey` + pre-check before create.
- **Server-side pricing:** never trust cart/client prices; re-read `priceMinor` from the DB at checkout and on cart display.
- **Availability:** re-check `status=PUBLISHED`, `moderationStatus=APPROVED`, and available stock at checkout; surface "out of stock"/"unavailable"/"price changed".
- **Ownership:** cart reads/writes always scoped to the authenticated `userId` or the guest `anonymousId`; a buyer can never read another's cart (no IDOR).
- **Cart merge safety:** merge runs in a transaction; quantities are clamped/validated; merged guest cart is deleted.
- **Quantity bounds:** validate 1–100 (consistent with existing checkout).
- **Multi-seller failure:** the whole checkout (group + child orders + reservations) is one transaction — any failure rolls back everything atomically.
- **COD:** each child order carries its own `Payment`/`Settlement`; no shared custody — consistent with the platform's "no wallet/escrow" boundary.

## 6. UI/UX implementation plan

- **Global site header** (new, shared): logo → home, category links (later), **cart icon with count** (client component reading the cart count).
- **Product detail:** add "Add to cart" (with quantity) next to "Buy now"; server action validates availability.
- **Cart page** (`/cart`): items **grouped by seller**, quantity steppers, remove, per-seller subtotal + shipping, "Checkout" CTA. Server component reads the cart; client components for mutations.
- **Checkout page** (replaces/extends `/checkout/[slug]`): single address form + per-seller order summary + grand total + COD note + place-order (idempotency key generated client-side, validated server-side).
- **Order confirmation:** buyer sees the order group + child orders; sellers see only their child orders (existing tenant isolation).
- **Empty/error states:** empty cart, unavailable product, price-changed notice, out-of-stock, "please sign in to keep your cart".

### Localization readiness (RTL/AR/FR/EN)
- Continue the existing **logical CSS** convention (`border-e`, `text-start`, `ps/pe`, `ms/me`, `justify-between`) — no hardcoded `left`/`right`.
- Root layout already sets `dir`/`lang` (currently `ltr`/`en`); keep it a single source to flip per locale.
- Keep user-facing strings centralized enough to swap for a dictionary later (full i18n is a separate milestone; this phase only avoids architectural rework).

## 7. Test strategy

- **Unit (pure logic):** cart item merge, group-by-seller, per-seller subtotal/delivery/total calculation, quantity/price/stock validation rules.
- **Integration (DB):** cart add/update/remove/clear; guest vs authenticated cart; guest→auth **merge**; checkout creates `OrderGroup` + N child orders + item snapshots + reservations; **idempotency** (duplicate key returns same group, no double reservation); **oversell/concurrency** (parallel checkout of the last unit fails for one); unavailable/price-changed rejection.
- **E2E (browser, later):** buyer adds products from two sellers → cart → checkout → one order group + two child orders; each seller sees only their child order; buyer sees the group.

## 8. Phased implementation sequence

1. **Isolated Neon dev branch** (blocker — see DB safety below).
2. **Schema + migration** (Cart, CartItem, OrderGroup; `Order.groupId`), validated with `prisma validate` on the dev branch.
3. **Cart domain + server actions** (add/update/remove/clear; guest via anonymous cookie; merge on login) + unit tests.
4. **Cart UI** — global header with cart, "Add to cart" on product detail, `/cart` page.
5. **Multi-seller checkout** — `createCheckoutAction` (group → child orders → reservations), idempotency; keep "Buy now" as a 1-item fast path.
6. **Order display** — buyer order-group view; seller child orders (existing isolation).
7. **Integration tests** (isolated test DB) + `npm test` / typecheck / lint / build.
8. (Later milestone) i18n/RTL extraction.

## DB safety (Step 3) — BLOCKER

- **Current Neon branches:** only `production` (`br-tiny-cherry-bafo4048`). **No isolated development branch exists.**
- Required before any migration: create a dev branch from production, e.g.
  `neon branches create --project-id purple-unit-34384682 --name dev`
  then add the dev `DATABASE_URL` / `DATABASE_URL_UNPOOLED` to the local env (and a shadow DB for `prisma migrate dev`, per Neon guidance).
- **Migrations will run against the dev branch only.** The production branch is not touched in this milestone.

## Approval required

This is audit/design only. Before implementation I will need your go-ahead to:
1. Create the Neon **dev** branch.
2. Apply the additive schema migration on **dev**.
3. Build the cart + multi-seller checkout code.

**Status: STOPPED.** No files modified, no migrations, no database writes, no deploy, no push.


