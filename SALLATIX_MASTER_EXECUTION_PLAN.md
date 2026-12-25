# SALLATIX — MASTER EXECUTION PLAN

> Authoritative source of truth for the entire Sallatix project.
> This document must be read at the start of every working session (Part XXIV).
> Status is updated after every meaningful milestone. Never mark anything
> VERIFIED without evidence.

**Last updated:** 2026-11-10
**Current phase:** PHASE 0 — Repository Audit & Master Plan (in progress)
**Overall completion:** ~25% (a real, tested MVP foundation exists in Git history but the working tree is currently emptied)

---

# 0. REPOSITORY AUDIT (PHASE 0 FINDINGS)

## 0.1 What exists

- Git repository at `C:\Users\aissa\sallatix`, branch `master`, 5 commits.
- Commit history:
  - `bddfe58` Initial foundation: Next.js 16 + Prisma schema + tested domain core
  - `1732705` Super Admin Control Center: authorization model, bootstrap, /admin modules
  - `ad3097c` Cycle 2: PostgreSQL, auth, RBAC, seller product workflow, public catalog
  - `ab5378b` Cycle 3: moderation, checkout, atomic inventory, order lifecycle, buyer/seller order views
  - `ecae731` Route admins to /admin after login (HEAD)
- HEAD (`ecae731`) contains **129 tracked files** — a coherent, tested platform.

## 0.2 Critical state: working tree emptied

The working directory currently contains **only `.git/`**. All 129 tracked files are
present in HEAD but are shown by `git status` as **deleted (unstaged)**:

```
129 files changed, 19705 deletions(-)
```

The prior work is fully recoverable via `git restore .` (or `git checkout -- .`).
Nothing has been committed as a deletion; the repository history is intact.

## 0.3 Audit conclusions

1. The prior work is **real, not a mockup**: tested domain core (money, inventory,
   order state, carrier status, COD reconciliation), a validated Prisma schema,
   scrypt + HMAC-session auth, RBAC with a Super Admin model, seller/product
   workflow, moderation, COD checkout, atomic inventory reservation, and 30
   database-backed integration tests.
2. The prior work is **architecturally aligned** with this constitution:
   modular monolith, money as integer minor units (ADR-0003), separate state
   machines, carrier abstraction mock-first with Digylog explicitly UNVERIFIED
   (ADR-0004), least-privilege admin model (ADR-0005), atomic inventory
   (ADR-0007).
3. **No secrets** are committed. `.env.example` holds placeholders only;
   `.gitignore` excludes `.env`, `.env.local`, `.env.*.local`.
4. **No `SALLATIX_MASTER_EXECUTION_PLAN.md`** previously existed.
5. **Recommendation:** restore the working tree from HEAD (`git restore .`) and
   continue incrementally from the verified foundation, rather than discarding
   tested code. The deletion may have been accidental or intentional; **this
   decision requires explicit user approval** before any restore/change.

## 0.4 Known gaps vs. this constitution (audit)

| Area | Status in prior work |
| --- | --- |
| Zod validation | NOT present — custom validators used (`src/lib/catalog/product-validation.ts`). Constitution requires Zod. |
| Environment validation | Partial — documented, but no runtime Zod validation of env vars. |
| Logging / error handling | NOT formalized. |
| i18n / localization (ar/fr/en, RTL) | NOT STARTED — `users.locale` exists, but no routing, dictionaries, or RTL. |
| Design system components | Partial — design tokens in `src/app/globals.css`; no centralized component library. |
| Email verification / password reset / session revocation | NOT implemented (ADR-0006 notes these as deferred). |
| Cart persistence | Deferred in prior work — checkout is direct order creation (multi-seller cart out of scope). |
| Carrier workspace / logistics UI | NOT STARTED — carrier status normalization only. |
| COD reconciliation workflow | Domain logic tested; full UI/flow pending. |
| Disputes / reviews / verification / suspicious activity | Schema-level only. |
| Recommendations / personalization | NOT STARTED. |
| SEO (sitemaps, robots, structured data, hreflang) | Schema fields only. |
| AI seller tools / agent OS | NOT STARTED (schema has `AIAgentExecution`). |
| Admin mutations | `/admin` is 15 read-only module pages; mutation workflows pending. |
| E2E tests | NOT STARTED (unit + integration only). |
| Email/SMS, object storage, payment providers | NOT configured (correctly not presented as operational). |

---

# 1. COMPLETE PROJECT VISION

Sallatix is a **trust-driven commerce and logistics operating system** for
Morocco, architected for later international expansion. Its operating model is:

**SELLERS ↔ BUYERS ↔ CARRIERS**

It combines: a marketplace, a seller operating system, a buyer experience,
carrier coordination, shipment lifecycle management, COD tracking and
reconciliation, trust and fraud prevention, business intelligence,
consent-aware recommendations, multilingual commerce, seller AI assistance, and
a future 10-agent AI operating system.

It must **not** be a generic classifieds clone, a Jumia copy, or a demo that
merely looks finished. Every implemented feature is connected to real business
logic, persistent data, permissions, validation, error handling, and tests.

# 2. PRODUCT PRINCIPLES (NON-NEGOTIABLE)

1. Never skip a requirement because it is complicated.
2. Never silently remove, weaken, or replace a requirement.
3. Never claim functionality works without evidence.
4. Never use fake production data to simulate success.
5. Never create dead buttons, fake forms, or decorative controls.
6. Never bypass authentication, authorization, validation, or security.
7. Never implement all modules in one uncontrolled batch.
8. Never advance a milestone while critical acceptance criteria remain unmet.
9. Never redesign the brand inconsistently between pages.
10. Never sacrifice security, accessibility, or business correctness for looks.
11. Never invent external API integrations or assume a carrier supports an API.
12. Never implement financial custody, escrow, wallets, or unauthorized payments.
13. Never delete working functionality without understanding dependencies and approval.
14. Never hide incomplete work behind misleading success messages.
15. Never fabricate reviews, transaction history, seller stats, or carrier performance.
16. Never confuse a successful build with a complete product.
17. Never treat AI-generated code as automatically correct.
18. Never make destructive changes to databases, repos, credentials, or production without explicit authorization.

# 3. BRAND AND VISUAL IDENTITY

**Feel:** modern, premium, reliable, technologically advanced, clear, human,
professional, distinctive, trustworthy. NOT a generic template, not a Jumia
clone, not an unfinished admin dashboard.

**Design system (centralized):** brand color palette, neutral palette, semantic
colors, typography and font hierarchy, spacing scale, border radius, shadows,
buttons, inputs, cards, badges, alerts, dialogs, dropdowns, tables, navigation,
skeletons, empty/error/loading/success states — all via design tokens and
reusable components. No hardcoded inconsistent styling.

**Visual quality:** clear hierarchy, consistent spacing, readable typography,
balanced layout, micro-interactions, responsive behavior, accessible contrast,
consistent component states on every important page.

**Responsive:** small phones, large phones, tablets, laptops, desktops, wide
monitors. Mobile is first-class, not a shrunk desktop.

**Visual verification:** browser screenshots and visual inspection (when browser
tools are available); check overflow, broken layouts, spacing, misalignment,
missing states, unreadable text, RTL defects, mobile nav, forms, tables, and
dashboard responsiveness. Never declare visual completion from source alone.

# 4. FUNCTIONAL REQUIREMENTS (SUMMARY)

**Buyer.** Public marketplace (home, categories, discovery, search, filters,
sorting, product detail, seller profiles, related/recommended products,
availability, shipping, trust indicators); cart (add/remove/qty/variant/stock/
price validation, persistence, seller-aware grouping); checkout (buyer info,
address, city/region, contact, shipping, COD availability, summary, delivery
cost, discounts, totals, terms acceptance, server-side price integrity);
account (profile, addresses, orders, tracking, notifications, wishlist,
reviews, disputes, returns, privacy/consent).

**Seller OS.** Onboarding (business profile, contact, store identity,
verification, approval, status, policies); dashboard (orders, sales, product
count, available/reserved inventory, low/out-of-stock, delivery status,
returns, complaints, product/seller performance); product management (CRUD,
publish/unpublish/archive, images, variants, SKU, categories, attributes,
price/sale price, inventory, shipping, status; server validation); inventory
(on hand/reserved/available/sold/returned/damaged; oversell prevention;
transactional reserve/release; movement history); analytics (orders, gross/net
sales, cancellations, returns, shipping costs, COD status, trends, low-stock;
revenue ≠ profit); notifications.

**Carrier OS.** Onboarding (profile, contact, service areas, cities, routes,
parcel capability, pricing, capacity, availability, documents, verification,
approval, status — verify Moroccan legal eligibility before onboarding
independent carriers); dashboard (pending requests, accepted, pickup,
deliveries, failed attempts, delays, returns, performance, COD records);
acceptance (view/accept/decline/reason/capacity); shipment events (shipment id,
type, timestamp, actor, role, source, evidence, prev/new state, notes;
distinguish self-reported vs verified).

**Internal logistics.** Seller shipment creation (origin, destination, buyer
contact, parcel details, weight/dims, declared value, COD amount, instructions,
return requirements, timing); carrier matching (service area, route,
availability, capacity, compatibility, price, performance, failure/cancellation/
complaint rates, COD reliability — only real configured data, else
"unavailable"); carrier selection (recommend → seller chooses → carrier
accepts/declines → assign); shipment state machine (controlled transitions, no
impossible transitions); proof of delivery (OTP/signature/evidence/buyer
confirmation — only supported, legal methods); returns.

**COD & reconciliation.** COD lifecycle (Expected, Collected, Reported,
Remitted, Settled, Disputed, Reconciled) modeled SEPARATELY from shipment
status; track expected/collected/reported/remitted amounts, settlement date,
discrepancy, responsible party, evidence, audit history. Delivery ≠ paid.
No platform wallet/escrow.

**Trust & disputes.** Seller trust (verification, verified-purchase reviews,
delivery performance, completion, cancellation/complaint rates, account age,
human-reviewed decisions — no fake ratings); fraud detection (explainable
alerts, preserved evidence, human review, appeals, no unfair penalties);
disputes (buyer complaint, seller response, evidence upload, carrier response,
support review, decision, resolution, audit trail — never delete evidence).

**Personalization.** Recommendations for anonymous/buyer/seller-shopper;
transparent hybrid algorithm (search relevance, category affinity, product
similarity, behavior, popularity, seller quality, stock, price, geography,
freshness); consent-aware behavioral events (views, searches, clicks, cart
adds, purchases, wishlist, explicit preferences); explainable reasons.

**Localization.** Arabic, French, English; locale routing, dictionaries,
localized nav/forms/validation/notifications/emails/SEO/currency/dates; full
RTL support (logical CSS, no hardcoded L/R); geography config (countries,
regions, cities, service areas, routes, currency, locale, availability).

**SEO.** Technical (canonicals, hreflang, sitemaps, robots, metadata, Open
Graph, structured data, internal links, pagination, indexation controls, image
optimization, correct status codes); commercial landing pages; informational
content later (no mass thin AI content); truthful schema only.

**AI seller tools.** Product listing assistant (suggest title/description/
category/attributes/keywords; never invent specs/certs/guarantees/stock; never
auto-publish; seller approval required); seller AI analyst (isolated by seller
id; inventory/sales/performance/demand; no cross-seller access; toggleable;
separate facts/calculations/estimates/recommendations).

**Admin.** Dashboard, users, sellers, buyers, carriers, products, categories,
orders, shipments, COD, disputes, reviews, moderation, verification, suspicious
activity, notifications, configuration, audit logs, analytics; strong auth,
server-side permissions, audited actions, least privilege, sensitive-action
confirmation, support/admin separation.

# 5. NON-FUNCTIONAL REQUIREMENTS

- **Correctness:** no fake data; real persistence, transactions, validation.
- **Security:** see §25. Minimal personal data; buyers protected from sellers/
  carriers beyond legitimate need.
- **Performance:** efficient queries, proper indexes, image optimization.
- **Reliability:** transactional integrity, idempotency, concurrency safety.
- **Accessibility:** WCAG 2.1 AA target; semantic HTML, contrast, keyboard nav,
  focus states, screen-reader labels, reduced-motion respect.
- **Responsiveness:** mobile-first across all breakpoints.
- **Observability:** structured logging, error handling, audit trails.
- **Maintainability:** modular monolith, clear boundaries, no circular deps.
- **Compliance:** Moroccan Law 09-08, CNDP, consumer protection, transport
  rules — documented, verified by legal review, never claimed without evidence.

# 6. ARCHITECTURE

**Modular monolith** (one deployable app + one PostgreSQL database). No
microservices without a demonstrated requirement.

Logical modules with clear responsibilities and controlled dependencies (no
circular deps): Identity · Users · Sellers · Buyers · Carriers · Catalog ·
Categories · Inventory · Orders · Payments/COD · Logistics · Reviews · Trust ·
Disputes · Notifications · Recommendations · Analytics · Localization · Admin ·
AI services · SEO.

Separation of concerns: domain logic (pure, framework-agnostic `src/lib/domain`)
→ application services → data access (Prisma) → UI (React). No complex business
logic inside React components.

Key decisions (from existing ADRs, carried forward):
- Separate state machines for order / payment / shipment / COD settlement; a
  single status string is never sufficient (ADR + §12).
- Money = integer minor units + explicit currency (ADR-0003).
- Carrier abstraction behind a provider-neutral interface, mock-first; Digylog
  UNVERIFIED, no fabricated status mapping (ADR-0004).
- Server-side RBAC over a permission matrix; role reloaded from DB each request
  (ADR-0005/0006).
- Atomic inventory reservation via conditional UPDATE in a transaction (ADR-0007).

Repository layout (current, from HEAD):

```
prisma/schema.prisma, seed.ts, migrations/
src/app/            # App Router routes (public, login, register, products,
                    #   checkout, account, dashboard, admin)
src/lib/domain/     # pure domain rules (money, inventory, order-state,
                    #   carrier-status, cod-reconciliation)
src/lib/auth/       # password, session, permissions, authorize, page-guard,
                    #   rate-limit, audit
src/lib/catalog/    # product/inventory/moderation actions + validation + queries
src/lib/commerce/   # order actions/queries, inventory-db (atomic reservation)
src/lib/admin/      # admin queries/safe-query
tests/integration/  # DB-backed integration tests (isolated sallatix_test DB)
docs/               # ARCHITECTURE, DATABASE_MODEL, DATABASE, ADMIN, ENVIRONMENT,
                    #   IMPLEMENTATION_MAP, adr/
```

# 7. TECHNOLOGY STACK

Carried forward (already installed, versions verified in HEAD):

- **Framework:** Next.js 16 (App Router), React 19, TypeScript strict.
- **Styling:** Tailwind CSS v4 (design tokens in `src/app/globals.css`).
- **Database:** PostgreSQL 16 (local via `docker-compose.yml`).
- **ORM:** Prisma 6.19.3 (classic `prisma-client-js`; pinned stable major — ADR-0002).
- **Testing:** Vitest 5 (unit + integration; `vitest.config.ts` /
  `vitest.integration.config.ts`).
- **Money:** integer minor units (ADR-0003).
- **Auth:** Node `scrypt` + HMAC-SHA256 signed stateless sessions (no external
  auth library — ADR-0005/0006). **Open decision:** keep this minimal model vs.
  adopt a maintained auth library (e.g. Lucia/Better Auth) — see Decision Log.

To add (planned, not yet installed):
- **Zod** for runtime schema validation (constitution requirement; replaces/augments
  the custom validators).
- **Object storage** (Cloudflare R2 / S3-compatible) for product images.
- **Email/SMS** provider for transactional notifications (unconfigured).
- **Redis** only if/when a shared rate-limit/session store is justified
  (ADR-0006 notes per-process rate limiting is dev-only).
- Background jobs only when necessary (schema has a `BackgroundJob` model).

Version policy: verify stable versions, check compatibility, avoid unnecessary
deps, document decisions (ADR).

# 8. DATABASE DESIGN

Target: PostgreSQL via Prisma. Money = integer minor units + currency column.
snake_case tables/columns, UPPER_SNAKE enums. Full model: `prisma/schema.prisma`;
summary: `docs/DATABASE_MODEL.md`.

Entity groups (already modelled):
- **Identity & access:** `users` (email, passwordHash, phone, name, role, status,
  locale), `addresses`.
- **Merchant:** `merchants` (owner 1:1, name, slug, status, verifiedAt),
  `merchant_settings`, `merchant_verifications`, `merchant_carrier_preferences`.
- **Catalog:** `categories` (self-ref), `products`, `product_variants`,
  `product_images`, `product_attributes`, `product_moderation_records`.
- **Inventory:** `inventory_items` (onHand + reserved; available = onHand −
  reserved), `inventory_movements` (auditable ledger).
- **Commerce:** `orders` (separate status/paymentState/paymentMethod, minor-unit
  amounts, idempotencyKey), `order_items` (snapshots), `order_events`.
- **Payments/finance:** `payments`, `payment_events` (verified flag),
  `settlements` (COD expected/collected/remitted + discrepancy).
- **Logistics:** `carriers`, `shipments`, `shipment_events` (source + raw +
  normalized status, idempotency), `carrier_webhook_events`, `returns`.
- **Trust:** `reviews` (unique `[orderId, productId, type]`), `disputes`,
  `dispute_evidence`.
- **Comms/privacy:** `notifications`, `notification_delivery_attempts`,
  `consent_preferences`.
- **Audit:** `audit_logs`.
- **Admin/ops:** `system_settings`, `integration_health_records`,
  `background_jobs`, `ai_agent_executions`, `support_tickets`.

Key invariants: unique `users.email`, `merchants.slug`, `products.slug`,
`orders.reference`, `orders.idempotencyKey`; unique `shipments.orderId` and
`settlements.orderId` (single-seller MVP); enums (not free strings) for all
critical lifecycles.

Deferred (from prior work, to revisit): cart/cart-item persistence (checkout is
direct order creation; multi-seller checkout out of scope); full double-entry
financial ledger (until commissions/payouts). These are **tracked, not
forgotten** — see §32.

# 9. AUTHENTICATION AND AUTHORIZATION

**Registration:** buyers, sellers, carriers. One person may be both buyer and
seller — seller capability comes from owning a `Merchant`, not a duplicate
account. Public self-registration assigns `BUYER` only; admin roles can never
be self-granted.

**Login:** email + password; secure session management; logout; session
expiration; password reset; email verification; rate limiting; account-status
checks; generic errors (no account enumeration).

**Password:** Node `scrypt` hashing (per-user salt, self-describing hash); never
store/log plaintext or expose secrets; validate inputs; brute-force protection.

**Authorization:** server-side role + permission matrix. Roles: Buyer, Seller,
Carrier, Support, Moderator, Admin, Super Admin. Least privilege; ownership
checks on every sensitive operation; never rely on client-side checks; role
reloaded from DB each request (fails closed).

**Account states:** pending verification / active / restricted / suspended /
disabled. Restrictions must affect actual backend behavior.

**Current status (from HEAD):** scrypt + HMAC signed session implemented and
tested; login/register/logout implemented + integration tested; RBAC + Super
Admin model + audit writer + owner bootstrap script implemented. **Gaps:**
email verification, password reset, server-side session revocation, shared
rate-limit store, and enforcement of all account states are not yet implemented.

# 10. SELLER SYSTEM

Seller = business operator, not just a user who uploads products.

- Onboarding: business profile, contact, store identity, verification, required
  documents (when applicable), approval workflow, account status, policies.
  Verification does not guarantee trustworthiness.
- Dashboard (data-backed): orders, sales, product count, available/reserved
  inventory, low/out-of-stock, delivery status, returns, complaints, product +
  seller performance.
- Product management: create/edit/publish/unpublish/archive, images, variants,
  SKU, categories, attributes, price/sale price, inventory, shipping, status;
  server-side validation.
- Inventory: on hand / reserved / available / sold / returned / damaged;
  oversell prevention; transactional reserve/release; movement history.
- Analytics: orders, gross/net sales, cancellations, returns, shipping costs,
  COD status, product performance, trends, low-stock warnings. Revenue ≠ profit;
  profit only with cost data.
- Notifications: new orders, cancellations, shipment events, stock alerts,
  returns, disputes, COD discrepancies, verification, system notices.

**Current status:** onboarding + product creation + order management + ownership
isolation implemented and integration tested. **Gaps:** inventory UI/movement
history, analytics, notifications, low-stock behavior, image upload, variants CRUD.

# 11. BUYER SYSTEM

Complete buyer journey: public marketplace (home, categories, discovery, search,
filters, sorting, product detail, seller profiles, related/recommended products,
availability, shipping, trust indicators); product detail (title, images,
description, price, variants, availability, seller info, verified indicators,
shipping, return policy, specifications, verified-purchase reviews, related
products, purchase actions); cart (add/remove/qty/variant/stock/price
validation, persistence, seller-aware grouping, totals); checkout (buyer info,
address, city/region, contact, shipping, COD availability, summary, delivery
cost, discounts, totals, terms; server-side price integrity); account (profile,
addresses, orders, order details, tracking, notifications, wishlist, reviews,
disputes, returns, privacy/consent). No fake order histories.

**Current status:** public catalog, product detail, checkout → order creation,
and buyer order list/detail are implemented (COD, server-side pricing, snapshots,
integration tested). **Gaps:** cart persistence, wishlist, reviews submission,
disputes/returns UI, notifications, addresses management UI, tracking.

# 12. CARRIER SYSTEM

Real carrier workspace:

- Onboarding: eligible business/carrier profile, contact, service areas, cities,
  routes, parcel capabilities, pricing, capacity, availability, documents,
  verification, approval, status. Verify Moroccan legal eligibility before
  onboarding independent carriers (don't assume everyone is eligible).
- Dashboard: pending shipment requests, accepted, pickup schedule, deliveries,
  failed attempts, delayed, returns, performance, COD collection records.
- Acceptance: view eligible requests, accept/decline/reason, report capacity.
- Shipment events: store shipment id, event type, timestamp, actor, role,
  source, evidence, previous/new state, notes; distinguish self-reported vs
  verified events.

**Current status:** NOT STARTED at UI/flow level. Domain has carrier-status
normalization (tested) and schema has `carriers`/`shipments`/`shipment_events`.

# 13. ADMIN SYSTEM

Real admin workspace: dashboard, users, sellers, buyers, carriers, products,
categories, orders, shipments, COD records, disputes, reviews, moderation,
verification, suspicious activity, notifications, platform configuration, audit
logs, analytics.

Admin safety: strong auth, server-side permissions, audited actions, least
privilege, sensitive-action confirmation, support/admin role separation. No
single unrestricted admin interface.

**Current status:** Super Admin Control Center at `/admin` exists with 15
read-only module pages, server-side guard (`guardAdminPage`), RBAC permission
matrix, audit writer, and owner bootstrap script (implemented + tested).
**Gaps:** mutation workflows (role change, moderation actions partially exist,
resolution, exports), full module functionality, and read-only placeholders must
become real backed data.

# 14. MARKETPLACE

Homepage, categories, product discovery, search, filters, sorting, product
detail pages, seller profiles, related products, recommendations, availability,
shipping information, trust indicators. Real persistent products; functional
search; server-side validation; responsive UI.

**Current status:** public homepage, catalog listing + pagination, and product
detail pages are implemented and DB-backed. **Gaps:** seller profiles,
categories browsing UI, richer filters, related/recommended products.

# 15. INVENTORY

Maintain distinct quantities: on hand, reserved, available, sold, returned,
damaged. Prevent overselling. Transactional stock reservation and release.
Stock movement history. Example: seller Ahmed with Product X=50, Y=80, G=50,
A=5, K=100 — an order must reserve/sell and update inventory correctly.

**Current status:** domain inventory rules tested; atomic conditional-UPDATE
reservation/release implemented and concurrency tested (ADR-0007).
**Gaps:** full inventory UI, movement-history ledger UI, low/out-of-stock
surfacing, sold/returned/damaged tracking, manual adjustments.

# 16. ORDERS

Buyer→seller order flow: creation with server-side pricing (never trust
client-supplied prices), item snapshots, idempotency (duplicate-submission
protection), separate order/payment/shipment/COD states, cancellation with
idempotent stock release, buyer + seller order views.

**Current status:** order creation (COD, snapshots, server-side pricing),
order lifecycle (confirm/fulfill/cancel/release), and buyer/seller order views
implemented + integration tested. **Gaps:** order events UI, full order state
flow UI, return/cancel request workflows.

# 17. LOGISTICS

Seller shipment creation (origin, destination, buyer contact, parcel details,
weight/dims, declared value, COD amount, instructions, return requirements,
timing); carrier matching (real configured data only, else "unavailable");
carrier selection (recommend → seller choose → carrier accept/decline →
assign); shipment state machine (Draft, Requested, Awaiting acceptance,
Accepted, Awaiting pickup, Picked up, In transit, Out for delivery, Delivery
attempted, Delayed, Delivered, Failed, Return requested, Returning, Returned,
Cancelled, Exception — valid transitions only); proof of delivery (OTP,
signature, evidence, buyer confirmation, authorized verification — only
supported/legal methods); returns (request, authorization, carrier assignment,
tracking, seller receipt, inventory reconciliation, COD adjustments, resolution).

**Current status:** carrier-status normalization tested; schema has shipments/
events/webhooks. **Gaps:** the full shipment lifecycle, matching, assignment,
tracking, POD, and returns are not yet built. Sallatix owns its logistics
coordination software — no Digylog dependency, no invented carrier APIs.

# 18. COD AND FINANCIAL RECONCILIATION

COD modeled separately from shipment status. Lifecycle: Expected, Collected,
Reported, Remitted, Settled, Disputed, Reconciled. Track expected/collected/
reported/remitted amounts, settlement date, discrepancy, responsible party,
evidence, audit history. Delivery ≠ paid; never auto-settle on delivery. No
platform wallet/escrow; no claim that Sallatix holds customer funds.

**Current status:** COD reconciliation domain logic tested
(`cod-reconciliation.ts`); `settlements` schema present; checkout creates PENDING
(not "paid") payment. **Gaps:** full COD lifecycle UI, remittance/settlement
workflows, discrepancy handling, seller/carrier visibility.

# 19. TRUST AND DISPUTES

Seller trust: verification status, verified-purchase reviews, delivery
performance, completion history, cancellation/complaint rates, account age,
human-reviewed decisions. No fake ratings; don't present thin data as reliable.

Fraud prevention: detect suspicious patterns (repeated failed orders, abnormal
frequency, duplicate activity, seller/fake-review/stock/price manipulation,
carrier anomalies); alerts must explain why, preserve evidence, support human
review and appeals, and avoid unfair penalties on weak signals.

Disputes: buyer complaint → seller response → evidence upload → carrier response
→ support review → decision → resolution → audit trail. Never delete evidence.

**Current status:** schema-level only (`reviews` with unique constraint,
`disputes`, `dispute_evidence`, `audit_logs`). **Gaps:** all trust/dispute flows
and fraud detection.

# 20. PERSONALIZATION AND RECOMMENDATIONS

Must work for anonymous visitors, buyers, and sellers who shop. Example:
"Kaman 4/4" → relevant violins + accessories + strings + cases + related
musical products. Start with a transparent hybrid algorithm (search relevance,
category affinity, product similarity, behavior, popularity, seller quality,
stock, price, geography, freshness). No expensive ML before data exists.

Track only appropriate, consent-aware events (views, searches, clicks, cart
adds, purchases, wishlist, explicit preferences). No invasive tracking, no
sensitive characteristics. Users can manage preferences; explicit overrides
inferred. Explainable reasons (e.g. "similar products", "based on recent
searches").

**Current status:** NOT STARTED.

# 21. LOCALIZATION AND INTERNATIONAL ARCHITECTURE

Arabic, French, English from the start. Locale routing, translation dictionaries,
localized navigation/forms/validation/notifications/emails/SEO/product/currency/
date formatting. Arabic RTL: verify navigation, forms, tables, dashboards,
icons, pagination, dialogs, product layouts, menus; logical CSS, no hardcoded
L/R. Geography: countries, regions, cities, service areas, routes, currency,
locale, availability. Country detection may suggest defaults; manual override
wins. Don't activate unsupported markets.

**Current status:** NOT STARTED (only `users.locale` default `"ar"` exists).

# 22. SEO AND DISCOVERY

Technical: canonicals, hreflang, XML sitemaps, robots.txt, metadata, Open
Graph, structured data, internal links, pagination, indexation controls, image
optimization, correct status codes. Commercial landing pages for categories/
brands/product types; avoid uncontrolled indexable filter combinations.
Informational content later (no mass thin AI content). Structured data only for
truthful, visible content (never fabricate reviews/ratings/availability/prices).

**Current status:** schema-level only (metaTitle/metaDescription/slug fields).

# 23. AI SELLER TOOLS

Product listing assistant: from a rough description, suggest title, description,
category, attributes, keywords, tags, missing info. Never invent specs/certs/
guarantees/stock; never auto-publish; seller approval required. Seller AI
analyst: isolated by seller id; analyze inventory/sales/performance/demand;
never access another seller's data; toggleable; separate verified facts,
calculations, estimates, recommendations.

**Current status:** NOT STARTED.

# 24. FUTURE 10-AGENT AI OPERATING SYSTEM

10 agents: General Manager, Seller Growth, Sales Intelligence, Analytics &
Traffic, SEO & Indexation, Marketing, Fraud Detection, Seller Success, Catalog
Quality, Customer Experience. Not autonomous in first release. Initial
architecture: controlled AI service layer, read-only analysis, suggestions,
structured outputs, human approval, audit logs, RBAC, tenant isolation, budget
limits, rate limits, kill switch. Later: carefully scoped reversible actions,
approval workflows, monitoring, rollback. Never unrestricted DB access to agents.

**Current status:** NOT STARTED (schema has `AIAgentExecution` for audit/cost).

# 25. SECURITY AND DATA PROTECTION

Protect against: broken access control, IDOR, SQL injection, XSS, CSRF (where
applicable), SSRF, rate-limit abuse, brute force, file-upload attacks, malicious
images, session abuse, privilege escalation, data leakage, race conditions,
payment manipulation, stock manipulation.

Controls: server-side validation, output escaping, secure sessions, access
control, file validation, safe object storage, audit logs, security headers,
secret management, dependency review. Minimize personal data; protect buyer data
from sellers/carriers beyond legitimate need.

Compliance: Moroccan Law 09-08, CNDP obligations, consumer protection, and
applicable marketplace/transport rules. Review legally; never claim compliance
without evidence.

**Current status:** scrypt + HMAC sessions, RBAC, server-side guards, audit
writer, ownership isolation, server-side pricing, atomic inventory — implemented
and tested. **Gaps:** security headers, CSRF posture review, file-upload
validation (images), full rate limiting (shared store), email verification,
session revocation, and formal security review.

# 26. TESTING STRATEGY

- **Unit tests** (Vitest): business rules, state transitions, calculations,
  validation, recommendation logic, permission checks.
- **Integration tests** (Vitest + isolated `sallatix_test` DB): database
  behavior, auth, orders, inventory, shipment assignment, COD reconciliation,
  disputes, notifications, isolation.
- **E2E tests** (browser-based, when available): complete real workflows.

Mandatory scenarios: Seller Ahmed (register → profile → products → inventory →
order → reserve → prepare → request shipment → select carrier → track → COD
reconcile → review sales/inventory); Buyer Mehdi (register → search "Kaman 4/4"
→ recommendations → view → cart → checkout → track → delivery → review →
dispute when appropriate); Carrier (register → verify → service areas → receive
request → accept → pickup → events → proof of delivery → COD report → failed
delivery/return). Failure scenarios: out-of-stock checkout, duplicate submission,
invalid state transition, unauthorized access, failed delivery, buyer refusal,
missing proof, COD discrepancy, return, carrier rejection, suspicious order,
seller suspension, invalid product data, network failure, concurrent inventory.
Never happy-path only.

**Current status:** unit tests (domain core + auth primitives) pass; 30
database-backed integration tests pass (per HEAD README). **Gaps:** E2E tests,
and tests for not-yet-built flows (logistics, COD reconciliation UI, disputes,
recommendations, i18n).

# 27. DEPLOYMENT

Docker-compatible, Coolify-compatible single-VPS deployment. Environment
validation at startup; no committed secrets; production secrets in the
deployment environment. Database backup/recovery procedure required before
production. Monitoring, logging, error handling.

**Current status:** `docker-compose.yml` (local PostgreSQL only); no production
deployment or CI/CD. **Gaps:** production build hardening, backups, monitoring,
deployment docs, staging.

# 28. FINANCIAL AND LEGAL BOUNDARIES

- No financial custody, escrow, wallets, or unauthorized payment processing.
- COD is tracked but Sallatix does not claim to hold customer funds.
- Online payments/custody only via appropriate financial providers after legal
  review.
- No invented external integrations or assumed carrier capabilities.
- Moroccan legal review (Law 09-08, CNDP, consumer protection, transport)
  required before activation of payments/transport/cross-border features.
- Never claim compliance or integration without evidence and legal review.

**Current status:** honored by prior work (COD-only, Digylog marked UNVERIFIED,
no payment provider configured). Maintain going forward.

# 29. IMPLEMENTATION PHASES (EXECUTION ROADMAP)

Phases follow the constitution (Part XXIII). Each shows current status mapped
from the audit. Status: NOT STARTED · IN PROGRESS · IMPLEMENTED · TESTED ·
VERIFIED · BLOCKED · DEFERRED.

| Phase | Name | Status (post-audit) | Notes |
| --- | --- | --- | --- |
| 0 | Repository audit + master plan | IN PROGRESS | This document. Restore decision pending approval. |
| 1 | Project foundation | IMPLEMENTED (partial) | Scaffold/TS/Tailwind/lint/format/tests exist. Missing: env validation (Zod), logging, error handling. |
| 2 | Brand + design system | IMPLEMENTED (partial) | Tokens in globals.css. Missing: component library, responsive shell, RTL, visual verification. |
| 3 | Database + architecture | VERIFIED | Schema, migrations, data access, domain services, seed. |
| 4 | Auth + identity | TESTED (partial) | scrypt/session/RBAC/login/register/logout done. Missing: email verify, password reset, revocation, shared rate-limit, account-state enforcement. |
| 5 | Marketplace | IMPLEMENTED (partial) | Home, catalog, search, product pages done. Missing: seller profiles, category browse, richer filters, related products. |
| 6 | Seller workspace | IMPLEMENTED (partial) | Onboarding, products, orders done. Missing: inventory UI, analytics, notifications, low-stock, variants CRUD, images. |
| 7 | Buyer workspace + checkout | IMPLEMENTED (partial) | Checkout → order + buyer orders done. Missing: cart, wishlist, addresses UI, reviews, disputes/returns UI, notifications, tracking. |
| 8 | Carrier workspace | NOT STARTED | Domain + schema only. |
| 9 | Internal logistics | NOT STARTED (domain only) | State machine/matching/assignment/tracking/POD/returns to build. |
| 10 | COD + reconciliation | IMPLEMENTED (partial) | Domain tested; full workflow UI pending. |
| 11 | Trust + admin | IMPLEMENTED (partial) | RBAC/audit/moderation done; disputes/reviews/verification/suspicious activity/admin mutations pending. |
| 12 | Localization + personalization | NOT STARTED | |
| 13 | SEO + content | NOT STARTED (schema only) | |
| 14 | AI seller tools | NOT STARTED | |
| 15 | AI agent infrastructure | NOT STARTED | |
| 16 | Production hardening | NOT STARTED | |
| 17 | Full end-to-end acceptance | NOT STARTED | |

**Sequence going forward (after approval & restore):** close Phase 1–4 gaps
(env validation via Zod, logging/error handling, auth completeness, design-system
components + RTL foundation) → then Phases 5–13 in order → Phases 14–15 → 16–17.
No uncontrolled batches; advance only when critical acceptance criteria pass.

# 30. ACCEPTANCE CRITERIA

Per phase, acceptance requires (as applicable): clean build, valid config, no
exposed secrets, documented setup, consistent + accessible + responsive design,
migrations + referential integrity + indexes + transaction tests, secure auth +
server-side authorization + cross-role tests, real persistent products +
functional search + server-side validation, accurate inventory + ownership
isolation + low-stock behavior, real orders + stock reservation + price
integrity + duplicate-submission protection + complete buyer journey, carrier
permissions + real assignment, valid shipment transitions + audit history +
real tracking + correct exceptions, separate shipment/COD records + correct
financial records, permission tests + evidence handling + audited admin actions,
correct translations + RTL + consent-aware recommendations, correct crawlability
+ no misleading schema + controlled indexation, no cross-seller AI leakage + no
fabricated claims + safe outputs, no unrestricted autonomous operations +
traceable outputs, production build + critical tests + deployment + backup/
recovery + security review, and full end-to-end scenario execution.

A feature is "Done" only when all 14 Definition-of-Done criteria are met
(requirements, architecture, UI, business logic, persistence, authorization,
validation, error handling, tests, responsive check, accessibility, integration,
documentation, master-plan status). A page that only looks complete is NOT done.

# 31. RISKS AND MITIGATIONS

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Working tree emptied (all files deleted) | Total loss if not restored | Restore from HEAD immediately (pending approval); verify build/tests. |
| Regressing tested functionality | Broken core | Controlled batches, run build + tests after each change. |
| i18n/RTL retrofits are invasive | High rework | Build RTL + logical-CSS discipline early (Phase 2). |
| Cart/checkout scope creep | Delay | Keep single-seller checkout; multi-seller cart explicit deferred. |
| Digylog/payment/external providers unverified | Blocking | Mock-first abstraction (ADR-0004); never fabricate capabilities. |
| Money/currency mistakes | Financial errors | Integer minor units everywhere (ADR-0003). |
| Concurrency oversell | Overselling | Atomic conditional UPDATE (ADR-0007), proven by test. |
| Security regressions | Data breach | Server-side guards, audit, security review before production. |
| Compliance (Law 09-08/CNDP) | Legal | Legal review before activation; never claim compliance. |
| AI agent safety | Leakage/autonomy | Tenant isolation, human approval, kill switch, budgets. |
| Solo-maintainer overhead | Slowdown | Modular monolith, minimal deps, ADRs. |

# 32. DEFERRED FEATURES (TRACKED, NOT FORGOTTEN)

| Feature | Reason | Dependencies | Reconsider when |
| --- | --- | --- | --- |
| Full 10-agent autonomous ops | Not safe yet | Trust, RBAC, AI infra | Foundational systems stable + approval |
| Advanced ML recommendations | Insufficient data | Behavioral data + consent | Sufficient real usage data |
| International country activation | Unsupported markets | Geography config, legal, logistics | Explicit per-market readiness |
| Multiple external carrier integrations | No verified providers | Carrier abstraction | Official docs + agreement |
| Digylog integration | No official docs/credentials | Digylog API docs + agreement | Provider verified |
| Advanced market intelligence / dynamic pricing / marketing automation / subscriptions / bidding | Large scope | Core commerce maturity | Core stable |
| Full mobile applications | Scope | Web platform stable | Demand + resources |
| High-volume distributed infra | Premature | Scale signals | Demonstrated load |
| Cart persistence + multi-seller checkout | Scope (prior work deferred) | Single-seller flow stable | Multi-seller requirement |
| Full double-entry ledger / commissions / payouts | Financial custody complexity | Legal + provider review | Monetization defined |

# 33. EXPLICIT EXCLUSIONS

- No financial custody, escrow, or platform wallets.
- No unauthorized payment processing; online payments only via approved providers
  after legal review.
- No fabricated external API integrations or carrier capabilities.
- No fabricated reviews, ratings, availability, prices, or seller/carrier stats.
- No fake order histories or simulated business success.
- No mass-produced thin AI content for SEO.
- No unrestricted autonomous AI actions in the first release.
- No activation of unsupported countries/carriers/payment methods.

# 34. DECISION LOG

| Date | Decision | Reason | Alternatives | Impact | Approval |
| --- | --- | --- | --- | --- | --- |
| 2026-10-21 | Modular monolith (Next.js + Prisma) | Solo maintainability, low cost | Microservices | One deployable, one DB | ADR-0001 |
| 2026-10-21 | Pin Prisma 6.19.3 | Stable major vs RC | Prisma 8 RC | Reliable migration path | ADR-0002 |
| 2026-10-21 | Money = integer minor units | Exact arithmetic | Decimal/float | No rounding drift | ADR-0003 |
| 2026-10-21 | Carrier abstraction mock-first, Digylog UNVERIFIED | No fabrication | Hardcode Digylog | No unverified claims | ADR-0004 |
| 2026-10-21 | Super Admin permission matrix, role from DB | Least privilege, fail-closed | Framework auth | Explicit, tested RBAC | ADR-0005 |
| 2026-10-21 | scrypt + HMAC signed stateless sessions | Minimal deps | Auth.js/Lucia/Better Auth | No runtime dep | ADR-0006 |
| 2026-10-21 | Atomic inventory via conditional UPDATE | Concurrency safety | read-then-write | Proven oversell prevention | ADR-0007 |
| 2026-11-10 | **Restore prior work from HEAD and continue** (recommended) | Preserve tested code; align with constitution | Start fresh | Keeps verified foundation | **PENDING user approval** |
| 2026-11-10 | Adopt Zod for runtime validation (Phase 1) | Constitution requires Zod | Custom validators only | Stronger boundary validation | Planned |
| 2026-11-10 | Re-evaluate auth library (keep custom vs adopt) | Constitution says "selected after evaluation" | Lucia/Better Auth | Possible dependency change | Open |

# 35. PROGRESS TRACKING

## Project Status

- **Current phase:** PHASE 0 — Repository audit + master plan.
- **Current milestone:** master plan creation; restore decision pending.
- **Overall completion:** ~25% (real tested MVP foundation exists in HEAD).
- **Verified completed modules:** domain core (money/inventory/order-state/
  carrier-status/COD), Prisma schema + migration, Super Admin RBAC + scrypt +
  sessions, auth login/register/logout, seller onboarding + products, moderation,
  checkout → order creation, atomic inventory, order lifecycle, buyer/seller
  order views.
- **Pending modules:** carrier workspace, logistics flows, COD reconciliation UI,
  disputes/reviews/verification/fraud, recommendations, i18n/RTL, SEO, AI tools,
  admin mutations, E2E, production hardening.
- **Blockers:** none technical; awaiting restore + plan approval.

## Requirement Tracking

Detailed requirement-by-requirement status lives in `docs/IMPLEMENTATION_MAP.md`
(must be reconciled with the constitution's phase numbering on next session).
Statuses: NOT_STARTED · PLANNED · IN_PROGRESS · IMPLEMENTED · TESTED · VERIFIED ·
BLOCKED · DEFERRED_WITH_APPROVAL. Never mark VERIFIED without evidence.

## Defect Tracking

| Bug ID | Severity | Description | Repro | Root cause | Fix | Verified |
| --- | --- | --- | --- | --- | --- | --- |
| — | — | None recorded yet | — | — | — | — |

## Session continuation (Part XXIV / XXV)

Every session: read this plan → `git status` → check phase → check notes →
identify unfinished tasks/blockers → verify repo reality vs. documented progress
→ work in controlled batches → report changes/tests/build/limitations → update
this plan after each milestone. Approval required before: major architecture
changes, destructive DB migrations, product-vision changes, removing core
functionality, payment-architecture changes, fund custody, external integrations,
public deployment, expensive infra, autonomous financial/admin AI actions.

---

*End of master plan. This document is the single source of truth; update it
after every meaningful milestone so a future session can resume from repository
evidence, not memory.*













