# Architecture Overview

## 1. Guiding principles

- **Modular monolith** — one deployable application, clear logical modules, no
  premature microservices (spec 4.2).
- **Solo-founder maintainability** — few moving parts, established technology,
  low recurring cost (spec 1.6).
- **Business logic out of UI** — domain rules live in `src/lib/domain/*` as
  pure, framework-agnostic functions (spec 4.2).
- **External API logic isolated** — carrier/payment providers are behind
  interfaces (spec 4.2, 11.8).
- **Money is integer minor units** — never floats (spec 6.3, ADR-0003).

## 2. Repository layout

```
sallatix/
├── prisma/
│   ├── schema.prisma      # PostgreSQL data model
│   └── seed.ts            # clearly-marked demonstration data
├── src/
│   ├── app/               # Next.js App Router (Server Components by default)
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   └── globals.css    # design tokens (Tailwind v4 @theme)
│   └── lib/
│       └── domain/        # pure, testable domain logic
│           ├── money.ts
│           ├── inventory.ts
│           ├── order-state.ts
│           ├── carrier-status.ts
│           └── cod-reconciliation.ts
├── docs/
│   ├── adr/               # Architecture Decision Records
│   └── ...
└── docker-compose.yml     # local PostgreSQL
```

## 3. Logical modules (spec 4.2)

The platform is organized into logical boundaries, not separate deployments:

Identity & Access · Merchant Accounts · Catalog · Inventory · Cart & Checkout ·
Orders · Payments · Logistics · Carrier Integrations · COD Reconciliation ·
Returns · Disputes · Reviews · Notifications · Search · Recommendations ·
Analytics · AI Services · Administration · SEO & Content · Audit & Compliance.

Circular dependencies between modules are forbidden. The domain layer
(`src/lib/domain`) is dependency-free and is the source of truth for business
rules.

## 4. Key domain decisions

- **Separate state machines** for commercial order state, payment state,
  shipment state, and COD settlement state. A single `status` string is never
  sufficient (spec 8).
- **Authoritative data** boundaries: internal order history is authoritative
  for order events; carrier events are authoritative for what the carrier
  reported; provider events are evidence of provider-reported state. Merchant
  confirmation is never treated as an external payment event (spec 26).
- **Delivery ≠ paid** in COD. Reconciliation is a distinct workflow (spec 9.3).

## 5. Concurrency & integrity

Inventory operations are intended to be transactional at the persistence layer
with the pure domain functions above providing the rules. The domain functions
guard against overselling, double-release, and negative stock (spec 7.4).

## 6. Testing strategy

- Unit tests (Vitest) for the domain core — runnable without a database.
- Integration tests (DB, auth isolation, concurrency) — require PostgreSQL.
- E2E journeys — require a full runtime; planned for later stages.

See `docs/IMPLEMENTATION_MAP.md` for status.
