# ADR-0002: PostgreSQL with a pinned stable Prisma major

- **Status:** Accepted
- **Date:** 2026-10-21

## Context

The specification prefers PostgreSQL and Prisma. At the time of writing the
Prisma `latest` dist-tag points at a release candidate (8.0.0-rc.23). Using an
unstable major for a production-oriented foundation violates the "no unstable
APIs" rule.

## Decision

- Use **PostgreSQL** as the database (supports enums, arrays, JSON, and
  `onDelete` referential actions needed by the domain model).
- Pin **Prisma 6.19.3** (latest stable 6.x). The classic `prisma-client-js`
  generator and the well-documented workflow (`migrate dev`, `generate`) are
  used.
- Evaluate Prisma 7/8 only after they reach a stable release and the migration
  cost is assessed.

## Consequences

- Enums, `String[]`, `Json`, and composite unique constraints are available.
- Migration path to a later Prisma major is expected but not urgent.
- `@types/node` and `tsx` are pinned to stable lines for reproducibility.
