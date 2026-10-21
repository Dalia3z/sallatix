# Sallatix

**Sell smarter. Manage better. Deliver with confidence.**

Sallatix is an intelligent commerce platform for Morocco (with an architecture
designed for later international expansion). It combines a marketplace, a
seller operating system, trust and transaction infrastructure, a smart
logistics network, and AI commerce intelligence.

This repository is the **engineering foundation** of that platform. It contains
real, tested domain logic and a validated relational data model — not a visual
mockup.

---

## Current status (honest)

| Area | Status |
| --- | --- |
| Project scaffold (Next.js, TS strict, Tailwind v4, Vitest) | ✅ Implemented |
| Domain core: money, inventory, order state, carrier status, COD settlement | ✅ Implemented + unit tested |
| Prisma schema (PostgreSQL) | ✅ Written + validated |
| Database migrations | ✅ Applied (PostgreSQL 16, `20261021094603_init`) |
| Super Admin authorization model (RBAC, permissions, scrypt, session) | ✅ Implemented + unit tested |
| Super Admin Control Center (`/admin`, 15 modules, server-side guarded) | ✅ Implemented |
| Authentication (login / register / logout, scrypt + signed sessions) | ✅ Implemented + integration tested |
| Seller onboarding + product creation workflow | ✅ Implemented + integration tested (tenant isolation) |
| Public catalog + product detail pages | ✅ Implemented + verified at runtime |
| Product moderation (approve / reject / suspend) | ✅ Implemented + integration tested |
| Checkout → order creation (COD, server-side pricing, snapshots) | ✅ Implemented |
| Atomic inventory reservation (concurrency-safe) | ✅ Implemented + concurrency tested |
| Order lifecycle (confirm / fulfill / cancel / release) | ✅ Implemented |
| Buyer + seller order views (tenant-isolated) | ✅ Implemented + integration tested |
| Database-backed integration tests | ✅ 30 tests pass (isolated `sallatix_test` DB) |
| Digylog integration | ⛔ Blocked (no official API docs / credentials yet) |
| Payment provider integration | ⛔ Blocked (no provider agreement yet) |

See `docs/IMPLEMENTATION_MAP.md` for the full requirement-by-requirement map.

---

## Technology stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript (strict)
- **Styling:** Tailwind CSS v4 (design tokens in `src/app/globals.css`)
- **Database:** PostgreSQL + Prisma ORM 6
- **Testing:** Vitest (unit tests for the domain core)
- **Money:** integer minor units (no floating point) — see ADR-0003

---

## Getting started

### Prerequisites

- Node.js >= 20.9 (tested on Node 24)
- npm
- PostgreSQL (local install or Docker) for database-backed work

### Install

```bash
npm install
```

### Run the domain unit tests (no database required)

```bash
npm test
```

### Type-check

```bash
npm run typecheck
```

### Validate the Prisma schema (no database required)

```bash
npm run db:validate
```

### Start a local PostgreSQL (optional, Docker)

```bash
docker compose up -d
```

### Apply migrations + seed demo data (requires PostgreSQL)

```bash
npm run db:migrate
npm run db:seed
```

### Bootstrap the Super Admin owner account (server-side, requires PostgreSQL)

```bash
# set ADMIN_EMAIL, ADMIN_PASSWORD (>= 12 chars, letter + digit), ADMIN_NAME
npm run admin:bootstrap
```

### Run the development server

```bash
npm run dev
```

---

## Documentation

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — modular monolith overview
- [`docs/DATABASE_MODEL.md`](docs/DATABASE_MODEL.md) — data model summary
- [`docs/DATABASE.md`](docs/DATABASE.md) — local PostgreSQL setup
- [`docs/ADMIN.md`](docs/ADMIN.md) — Super Admin Control Center
- [`docs/ENVIRONMENT.md`](docs/ENVIRONMENT.md) — environment variable reference
- [`docs/IMPLEMENTATION_MAP.md`](docs/IMPLEMENTATION_MAP.md) — requirement status
- [`docs/adr/`](docs/adr/) — Architecture Decision Records

---

## What this project is *not*

- It does not fake functionality: a button only performs what its label says,
  metrics come from defined calculations, and unconfigured providers are not
  presented as operational.
- It does not fabricate external integrations, credentials, prices, or
  carrier capabilities. Unverified vendor claims (e.g. Digylog) are marked
  UNVERIFIED and are not hard-coded as facts.

## License

UNLICENSED — proprietary. All rights reserved.
