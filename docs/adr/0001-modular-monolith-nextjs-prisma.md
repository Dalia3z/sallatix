# ADR-0001: Modular monolith with Next.js App Router + Prisma

- **Status:** Accepted
- **Date:** 2026-10-21

## Context

Sallatix must be built and maintained by a solo founder, keep recurring costs
low, and deploy on a single VPS via Coolify. The product spans many domains
(marketplace, seller OS, logistics, trust, AI) but they are tightly coupled.

## Decision

Build a **modular monolith**:

- Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS v4.
- Server Components by default; Client Components only where interaction
  requires them.
- Prisma ORM over PostgreSQL.
- Logical modules (Identity, Catalog, Orders, Logistics, etc.) as folders and
  clear responsibilities — not separate deployments.
- Business rules live in a dependency-free `src/lib/domain` layer.

## Consequences

- One deployable, one database, simple ops. Lower cost and complexity.
- Discipline required to avoid circular dependencies between modules.
- Adding carriers/payment providers is done via interfaces (ADR-0004), which
  preserves the ability to expand without re-architecting.
- A future split into services is possible but not planned (YAGNI).
