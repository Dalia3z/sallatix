# SALLATIX — PHASE 7B REPORT: CART DOMAIN & SERVER ACTIONS

**Status:** COMPLETE (stopping after Phase 7B, awaiting approval for Phase 7C UI)
**Scope:** Cart backend/domain only — no UI, no checkout, no OrderGroup creation.
**Database target for tests:** Neon `dev` branch only (`ep-damp-hall-baxld7w7`), unpooled connection. Production untouched.

---

## 1. Implemented domain operations

| Operation | Function | File |
|---|---|---|
| Get cart (with items + live prices) | `getCartWithItems(cartId)` | `src/lib/cart/cart-queries.ts` |
| Add product (create or increment) | `addCartItem(cartId, productId, variantId, quantity)` | `src/lib/cart/cart-service.ts` |
| Update quantity (set absolute) | `setCartItemQuantity(cartId, itemId, quantity)` | `src/lib/cart/cart-service.ts` |
| Remove item | `removeCartItem(cartId, itemId)` | `src/lib/cart/cart-service.ts` |
| Clear cart | `clearCart(cartId)` | `src/lib/cart/cart-service.ts` |
| Merge guest → user | `mergeGuestCartIntoUser(userId, guestAnonymousId)` | `src/lib/cart/cart-service.ts` |
| Merge on login/register | `mergeGuestCartOnLogin(userId)` | `src/lib/cart/cart-service.ts` |

Business logic lives in `cart-service.ts`/`cart-domain.ts`; Server Actions are thin wrappers. Pure helpers (quantity policy, token hashing, line identity) are in `cart-domain.ts` and unit-tested in isolation.

## 2. Guest cart security architecture

- **Token:** `generateGuestToken()` → `crypto.randomBytes(32).toString("base64url")` (256-bit, cryptographically secure).
- **Cookie:** `sallatix_cart`, set with `httpOnly: true`, `sameSite: "lax"`, `secure: NODE_ENV === "production"`, `path: "/"`, `maxAge` 30 days.
- **Storage:** only `sha256(token)` (hex) is stored in `Cart.anonymousId`. The raw token never touches the database, responses, or logs.
- **Ownership:** every operation resolves the cart by `sha256(cookie token)`, so a visitor can only ever address their own cart. No client-supplied cart/user id is accepted.
- **No schema change required** — the existing `anonymousId` column stores the hash.

## 3. Authenticated cart authorization

- Identity is derived **only** from `getAuthContext()` (the HMAC-verified session); `userId` is never read from client input.
- Staff roles (`SUPER_ADMIN`/`ADMIN`/`SUPPORT_AGENT`, via `isAdminRole`) are denied a cart.
- Operations are scoped by the resolved `cartId` + `itemId` (`where: { id: itemId, cartId }`), so one buyer can never mutate another buyer's lines (cross-user isolation tested).
- Seller/admin authorization boundaries are untouched — the cart module does not read or modify any seller/admin guard.

## 4. Product and inventory validation

Every mutation validates server-side, in a transaction, before writing:

1. Product exists and is `PUBLISHED` + `moderationStatus: APPROVED`.
2. Product's merchant `status === "ACTIVE"`.
3. If a variant is requested, it exists **and** belongs to that product (`id + productId`).
4. Quantity is a positive integer in `1..100`.
5. Available inventory `onHand - reserved >= quantity` (read from the authoritative `InventoryItem`).

Prices/seller/stock are always re-read from the DB — the browser is never trusted. **Adding to the cart does NOT reserve inventory**; atomic reservation remains part of the checkout process (Phase 7C+).

## 5. Duplicate prevention & concurrency strategy

The Phase 7A schema's `@@unique([cartId, productId, variantId])` does not dedupe rows where `variantId IS NULL` (Postgres NULLs are distinct). No schema change was made. Instead:

- Each mutation runs inside `prisma.$transaction` and first executes `SELECT id FROM carts WHERE id = … FOR UPDATE`.
- This takes an exclusive lock on the **parent cart row**, serializing all writers to the same cart.
- A subsequent `findFirst({ cartId, productId, variantId })` then correctly dedupes NULL-variant lines, and an update/create follows — so concurrent adds/updates can never create duplicate logical items or lose quantity.

This is a reviewed parent-row-lock alternative to find-then-update; the NULL-variant and concurrent-add cases are covered by integration tests (one line, correct summed quantity).

## 6. Guest → user merge behavior

`mergeGuestCartOnLogin(userId)` runs immediately after `createSession()` in both `loginAction` and `registerAction` (the narrowest integration point). It:

1. Reads the guest token from the cookie; no token → no-op.
2. Merges only the cart whose `anonymousId` matches `sha256(token)`.
3. Sums quantities per `(productId, variantId)` using `addQuantities` (clamped to 1–100).
4. Revalidates each product (PUBLISHED + APPROVED + ACTIVE merchant); unavailable/deleted products are dropped.
5. Deletes the guest cart (so a repeated merge is a no-op).
6. Clears the guest cookie in a `finally` block.

The whole merge is wrapped so it **cannot break login/register** (best-effort, errors logged).

## 7. Server Actions created

`src/lib/cart/cart-actions.ts` (all `"use server"`, Zod-validated, safe result `{ ok?, error? }`):

- `addToCartAction(prev, formData)` — `productId`, optional `variantId`, `quantity` (coerced int 1–100).
- `updateCartItemAction(prev, formData)` — `itemId`, `quantity`.
- `removeCartItemAction(prev, formData)` — `itemId`.
- `clearCartAction()`.

Each resolves the cart (session or guest), enforces authorization, calls the service, and `revalidatePath("/cart")`. Database errors are never surfaced (generic messages only).

## 8. Files changed

**New:**
- `src/lib/cart/cart-domain.ts`
- `src/lib/cart/cart-service.ts`
- `src/lib/cart/cart-queries.ts`
- `src/lib/cart/cart-actions.ts`
- `src/lib/cart/cart-domain.test.ts`
- `tests/integration/cart.test.ts`

**Modified:**
- `src/lib/auth/auth-actions.ts` (+3 lines — merge on login/register)
- `vitest.integration.config.ts` (+1 line — `TEST_DATABASE_URL` override; default unchanged)

**Pre-existing uncommitted work preserved (NOT touched):** `prisma/schema.prisma`, the Phase 7A migration, `src/app/icon.png` (user's favicon), Phase 6C/7A report docs.

## 9. Tests & exact results

| Gate | Result |
|---|---|
| `npx prisma validate` | ✅ valid |
| `npm run typecheck` | ✅ exit 0 |
| `npm run lint` | ✅ exit 0 |
| `npm test` (unit) | ✅ 12 files / **96 passed** (7 new: `cart-domain.test.ts`) |
| `cart.test.ts` integration (Neon dev, unpooled) | ✅ **12 passed** (23.12s) |
| `auth.test.ts` integration (Neon dev, regression) | ✅ 6 passed (2.38s) |

Integration coverage: guest cart creation, add/update/remove/clear, NULL-variant dedup, variant-vs-foreign-variant, 6-way concurrent add, invalid quantities, unknown product/insufficient stock, cross-user isolation, merge (sum + guest delete), repeated-merge no-op, unavailable-product drop on merge, live price re-read.

## 10. Remaining limitations

- `mergeGuestCartOnLogin`'s cookie read/clear uses `next/headers` `cookies()` and is therefore exercised only in the running Next.js app (the DB merge it calls is fully integration-tested). The auth integration test confirms no regression in the auth data path.
- Cart does **not** reserve inventory (by design); final availability is enforced at checkout.
- Quantity cap is a fixed constant (`MAX_CART_QUANTITY = 100`) in `cart-domain.ts`.
- Integration tests write to the Neon **dev** branch and leave test-namespaced rows (users/merchant/products/inventory; carts are cleaned up in `afterAll`) — consistent with the existing integration-test convention.
- `setCartItemQuantity` identifies lines by `itemId` (UI will hold item ids); add/remove remain idempotent.

## 11. Production untouched

- No production connection, migration, deploy, or push was performed.
- `prisma validate` loads `.env` for schema parsing only (no DB connection).
- All DB-backed tests used `TEST_DATABASE_URL` = the dev branch's **unpooled** URL (`DATABASE_URL_UNPOOLED` from `.env.development.local`); the `young-hat` production host was never contacted.
- Production schema remains at Phase 6C (38 tables); the cart/order-group schema exists only on the dev branch.

---

**STOPPED after Phase 7B** — awaiting explicit approval before Phase 7C (cart UI + global header + `/cart` page).

