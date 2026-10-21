# Implementation Map

Status values (spec 25, Step 3): **NOT STARTED · IN PROGRESS · IMPLEMENTED ·
TESTED · VERIFIED · BLOCKED · DEFERRED**.

> A feature is marked **TESTED** only if automated tests exist and ran; **VERIFIED**
> only with execution evidence in a real environment. Everything else is stated
> honestly. "Implemented" = code exists; it may not yet be tested end-to-end.

Legend for the "Evidence" column: `code` (source present), `test` (unit tests),
`db` (requires PostgreSQL), `ext` (external provider/credentials required).

## Phase 0 — Engineering foundation

| Requirement | Where | Status | Evidence |
| --- | --- | --- | --- |
| Project setup (Next.js 16, TS strict, Tailwind v4) | root config, `src/app` | IMPLEMENTED | code |
| Application architecture (modular monolith) | `docs/ARCHITECTURE.md` | IMPLEMENTED | docs |
| Database schema (PostgreSQL) | `prisma/schema.prisma` | IMPLEMENTED | code (+`prisma validate`) |
| Money domain | `src/lib/domain/money.ts` | TESTED | test |
| Inventory domain (reserve/release/deduct/restock) | `src/lib/domain/inventory.ts` | TESTED | test |
| Order state machine | `src/lib/domain/order-state.ts` | TESTED | test |
| Carrier status normalization | `src/lib/domain/carrier-status.ts` | TESTED | test |
| COD settlement reconciliation | `src/lib/domain/cod-reconciliation.ts` | TESTED | test |
| Design system tokens | `src/app/globals.css` | IMPLEMENTED | code |
| Environment configuration | `.env.example`, `docs/ENVIRONMENT.md` | IMPLEMENTED | docs |
| Database migrations (apply to DB) | `prisma/migrations/20261021094603_init` | VERIFIED | db (applied) |
| Seed data (demo) | `prisma/seed.ts` | VERIFIED | db (seeded) |
| Authentication | `src/lib/auth/*`, `src/app/login`, `src/app/register` | VERIFIED | test + db |
| Authorization (RBAC) | `src/lib/auth/permissions.ts`, `seller.ts`, `page-guard.ts` | VERIFIED | test + db |
| Internationalization foundation | — | NOT STARTED | — |
| Logging / error handling / validation | — | NOT STARTED | — |
| Development & deployment docs | README, docs/, docker-compose.yml | IMPLEMENTED | docs |

## Phase 1 — Commerce MVP

| Requirement | Where | Status | Evidence |
| --- | --- | --- | --- |
| Public marketplace pages | `src/app/page.tsx`, `src/app/products` | VERIFIED | code + runtime |
| Product catalog / search / filters | `src/app/products` (catalog + pagination) | VERIFIED | code + db |
| Product detail pages | `src/app/products/[slug]` | VERIFIED | code + db |
| Merchant registration / profiles | `src/app/dashboard/onboarding` | VERIFIED | code + db |
| Seller dashboard | `src/app/dashboard/*` | VERIFIED | code + db |
| Product creation workflow | `src/app/dashboard/products/new`, `src/lib/catalog/product-actions.ts` | VERIFIED | code + db |
| Product ownership isolation | `src/lib/catalog/queries.ts` (merchantId filter) | VERIFIED | integration test |
| Order creation | `src/lib/commerce/order-actions.ts`, `src/app/checkout` | VERIFIED | code + integration test |
| Order state management | `src/lib/commerce/order-actions.ts` + `order-state.ts` | VERIFIED | integration + unit test |
| Buyer order tracking | `src/app/account/orders` | VERIFIED | code + integration test |
| Seller order management | `src/app/dashboard/orders` | VERIFIED | code + integration test |
| COD workflow (order placement) | checkout creates PENDING payment (not "paid") | IMPLEMENTED | code |
| Atomic inventory reservation | `src/lib/commerce/inventory-db.ts` (conditional UPDATE) | VERIFIED | concurrency test |
| Order cancellation + stock release | `order-actions.ts` (idempotent release) | VERIFIED | integration test |
| Manual shipment management | — | NOT STARTED | — |
| Carrier abstraction layer | `src/lib/domain/carrier-status.ts` | IN PROGRESS | test |
| Mock carrier | status map only | IN PROGRESS | test |
| Delivery status history | schema (`shipment_events`) | IMPLEMENTED | code |
| Return / cancellation workflows | schema + state machine | IMPLEMENTED | code |
| Dispute initiation | schema | IMPLEMENTED | code |
| Verified-purchase reviews | schema + uniqueness | IMPLEMENTED | code |
| Basic business analytics | — | NOT STARTED | — |
| Admin operations (moderation) | `src/lib/catalog/moderation-*`, `src/app/admin/catalog` | VERIFIED | code + integration test |
| Fraud-prevention controls | — | NOT STARTED | — |
| Transactional notifications | schema | IMPLEMENTED | code |
| SEO | schema fields (metaTitle/Description, slugs) | IMPLEMENTED | code |
| Consent-aware analytics | schema (`consent_preferences`) | IMPLEMENTED | code |
| Security & audit logging | `audit_logs` + `writeAuditLog` | VERIFIED | integration test |

## Phase 2 — Digylog integration

| Requirement | Status | Evidence |
| --- | --- | --- |
| Shipment creation / tracking / webhooks / COD | BLOCKED | ext (no official docs/credentials) |
| Status normalization for Digylog | BLOCKED | ext (map intentionally empty — ADR-0004) |

## Phase 3+ — Merchant intelligence, multi-carrier, AI, monetization

| Requirement | Status |
| --- | --- |
| Merchant AI assistant / listing / inventory coach | NOT STARTED |
| Analytics & forecasting | NOT STARTED |
| Multi-carrier network & comparison | NOT STARTED |
| Ten-agent AI operating system | NOT STARTED |
| Monetization & international expansion | DEFERRED |

---

## Acceptance criteria status (spec 29)

- **Marketplace** — NOT STARTED (requires live DB-backed pages).
- **Seller OS** — NOT STARTED (domain logic ready, UI/persistence pending).
- **Orders** — IN PROGRESS (state machine + money + inventory tested; order
  creation/persistence pending).
- **Logistics** — IN PROGRESS (status normalization tested; adapter runtime
  pending; Digylog BLOCKED).
- **Trust** — IMPLEMENTED at schema level (reviews/disputes/audit), flows
  pending.
- **Payments** — IMPLEMENTED at schema level (payment/settlement separation);
  no provider configured (correctly not presented as operational).
- **AI** — NOT STARTED.
- **SEO** — IMPLEMENTED at schema level (metadata/slug fields), pages pending.
- **Security** — IN PROGRESS (Super Admin authorization model implemented +
  tested; end-to-end login flow pending).
- **Delivery quality** — IN PROGRESS (build/typecheck/tests pending first run).

## Super Admin Control Center (`/admin`)

| Requirement | Where | Status | Evidence |
| --- | --- | --- | --- |
| Dedicated authorization model (SUPER_ADMIN/ADMIN/SUPPORT_AGENT) | `src/lib/auth/permissions.ts` | TESTED | test |
| Privilege-escalation guard (`canAssignRole`) | `src/lib/auth/permissions.ts` | TESTED | test |
| scrypt password hashing | `src/lib/auth/password.ts` | TESTED | test |
| HMAC-signed session tokens (no role in token) | `src/lib/auth/session.ts` | TESTED | test |
| Server-side guard (fails closed) | `src/lib/auth/authorize.ts`, `page-guard.ts` | IMPLEMENTED | code |
| Append-only audit writer | `src/lib/auth/audit.ts` | IMPLEMENTED | code |
| Owner bootstrap (server-side script) | `scripts/bootstrap-admin.ts` | IMPLEMENTED | code (needs db) |
| Admin shell + navigation (15 modules) | `src/app/admin/*` | IMPLEMENTED | code (+build) |
| Dashboard + 14 module pages (read-only, honest states) | `src/app/admin/*` | IMPLEMENTED | code (+build) |
| Admin schema entities (settings, jobs, health, AI, tickets) | `prisma/schema.prisma` | IMPLEMENTED | validate |
| Mutation workflows (role change, moderation, resolution, exports) | — | NOT STARTED | — |

## External dependencies still required

1. ~~PostgreSQL instance~~ — ✅ resolved: a local PostgreSQL 16 instance now runs for
   development (see `docs/DATABASE.md`).
2. Digylog official API docs + credentials + commercial agreement (Phase 2).
3. A payment provider (only COD workflow is modelled; no provider configured).
4. Email/SMS provider for transactional notifications.
5. AI model provider (for later phases).
6. Cloudflare R2 credentials for object storage.
