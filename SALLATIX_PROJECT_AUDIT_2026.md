# SALLATIX — PROJECT AUDIT (where we are & what's left)

**Date:** 2026-11-10
**Method:** READ-ONLY audit of the working tree, git history, schema, and all active routes/modules, cross-referenced against `SALLATIX_CART_ARCHITECTURE_AUDIT.md` and the Master Execution Plan.

---

## 1. Snapshot (verified)

| | |
|---|---|
| Stack | Next.js 16 (Turbopack) + Prisma/PostgreSQL (Neon) + Tailwind v4 + Vitest |
| Commits | 17 (foundation → storefront) |
| Schema | 41 tables, 3 migrations (`init`, `add_cart_and_order_group`, `add_carrier_operator_role`) |
| Tests | 96 unit tests pass · cart 12 + auth 6 integration (vs Neon dev) · typecheck / lint / build green |
| Data | Neon dev & production now hold the 50-product test dataset (5 sellers, 2 buyers, 5 categories) |

---

## 2. What is DONE and WORKING

### 2.1 Domain core (pure, tested)
- Money as **integer minor units** (ADR-0003) — `money.ts`, tested.
- **Inventory** (available = onHand − reserved), `inventory.ts`, tested.
- **Order state machine** (explicit transitions + cancellation), `order-state.ts`, tested.
- **Carrier status** normalization + **COD reconciliation** — tested.

### 2.2 Auth & authorization (complete)
- scrypt password hashing + HMAC-signed sessions, role reloaded per request, fail-closed `getAuthContext`.
- Login / register (buyer **+ seller + livreur/CARRIER_OPERATOR**) / logout, IP rate-limiting.
- RBAC: SUPER_ADMIN > ADMIN > SUPPORT_AGENT + BUYER/SELLER/CARRIER_OPERATOR; least-privilege permission matrix.
- Seller = user + Merchant; tenant isolation enforced server-side.
- Append-only audit log.

### 2.3 Admin Control Center (14 modules + dashboard)
`ai, catalog, integrations, logistics, notifications, orders, payments, reports, returns, security, seo, settings, settlements, users` — all behind server-side guards.

### 2.4 Seller dashboard
`onboarding` (create store), `products` (list/create + stock), `orders` (list/detail + confirm/cancel).

### 2.5 Catalog
- Products + categories + **search (name, case-insensitive)** + **category filter**.
- Moderation (approve/reject/flag) + product validation + inventory actions.

### 2.6 Single-seller checkout (works end-to-end)
- `/products/[slug]` → "Buy now" → `/checkout/[slug]` → order + item snapshot + address + **atomic inventory reservation** in one transaction, server-computed price, **idempotency key** (no double orders).
- **Guest checkout → register → resume** (just shipped).
- Order lifecycle (confirm → prepare → ship…) + COD model; buyer `/account/orders`, seller `/dashboard/orders`.

### 2.7 Cart backend (Phase 7A/7B) — logic done, UI missing
- `Cart`/`CartItem`/`OrderGroup` schema; guest (anonymous HttpOnly cookie, SHA-256 token) + authenticated carts; merge on login; parent-row `FOR UPDATE` locking (no NULL-variant duplicates, concurrency-safe); full service + server actions + 12 integration tests.

### 2.8 Storefront (just shipped)
- Homepage = product storefront (hero search, category chips, product grid).
- Global header (logo + search + sign in/register).
- **Professional responsive product cards** — discount badge, condition badge, category emoji, hover lift/zoom; 3 forms: horizontal **scroll** rail + fixed **grid** + **dynamic** hover.

---

## 3. What is MISSING (the gaps)

### 3.1 The buyer journey is NOT yet complete (highest impact)
Per the architecture audit, these remain:

| Gap | Where it sits | Impact |
|---|---|---|
| **Cart UI (Phase 7C)** | header cart + count, "Add to cart" on product detail, `/cart` page | The cart backend exists but buyers can't use it. **No `/cart` route today.** |
| **Multi-seller checkout (Phase 7D)** | `createCheckoutAction` → `OrderGroup` + N child `Order`s + reservations | Checkout is still single-item "Buy now"; the multi-seller schema is unused. |
| **Order-group display** | buyer sees group + child orders; seller sees only their child orders | Group model exists, no view. |

### 3.2 Visual / product data
- **No product images** — cards use emoji placeholders (`ProductImage` model exists, unused). Biggest visual "wow" gap.
- No rating/review data surfaced (model exists, no UI/actions).

### 3.3 Broader roadmap (from Master Plan)
- **i18n / RTL** (ar/fr/en) — not started (critical for Morocco).
- Email verification / password reset / session revocation — deferred.
- Real **payments** integration (COD modeled only) + **COD settlement reconciliation UI**.
- Returns & disputes UI (admin stubs only).
- Notifications UI (schema exists).
- Full-text search / autocomplete (basic `contains` only).
- SEO / sitemap (admin stub).
- AI agents (stubs).

---

## 4. The "wow" roadmap (prioritized)

1. **Complete the buyer journey** → Cart UI + multi-seller checkout + order confirmation.
   *Browse → add multiple sellers to cart → /cart (grouped by seller) → checkout → one OrderGroup + N child orders → confirmation.* This is the moment the site becomes a real marketplace.
2. **Product images** → real image upload/seeding → cards/details look like AliExpress.
3. **Arabic + RTL** → the site speaks to Morocco.
4. **Reviews + ratings** → trust signals.
5. **Payments + settlements + returns** → full commerce close-out.

## 5. Honest assessment

- **~60–65% of a real marketplace.** The foundation is unusually solid: integer money, atomic inventory (no oversell), fail-closed auth, tenant isolation, explicit state machines, idempotent checkout, a concurrency-safe cart backend — all **tested**. Most projects never get this right.
- **The gap is mostly the *visible* buyer layer** — cart UI, multi-seller checkout, images — plus localization. The hard, risky engineering (money, concurrency, auth, isolation) is already behind us.

## 6. Recommendation (next build)

Ship **Phase 7C/7D** — Cart UI + multi-seller checkout — as one milestone, because they form a single user story and the schema + cart backend are already in place:

1. Global header with **cart icon + live count** (client component reading the cart).
2. **"Add to cart"** (with quantity) next to "Buy now" on `/products/[slug]`.
3. **`/cart`** page — items grouped by seller, quantity steppers, remove, per-seller subtotal, checkout CTA.
4. **`createCheckoutAction`** — cart → `OrderGroup` + one child `Order` per seller + snapshots + atomic reservations + idempotency.
5. Order confirmation — buyer sees group + children; sellers see only their own.
6. Tests (unit: group-by-seller/totals; integration: full multi-seller checkout + idempotency + oversell).

---

**Status: AUDIT COMPLETE.** No files modified except this report. Awaiting go-ahead to start Phase 7C/7D.

