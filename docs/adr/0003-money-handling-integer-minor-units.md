# ADR-0003: Money as integer minor units (no floating point)

- **Status:** Accepted
- **Date:** 2026-10-21

## Context

The specification forbids floating-point arithmetic for financial calculations
and requires an explicit currency for every amount. `Decimal` in Prisma is
exact for storage but awkward for arithmetic and JSON serialization; `float`
is forbidden.

## Decision

- Represent all monetary amounts as **integer minor units** (e.g. 149999 =
  MAD 1,499.99), stored as Prisma `Int` columns, always alongside an explicit
  `currency` string column.
- All arithmetic (add, subtract, multiply by integer quantity) operates on
  integers in `src/lib/domain/money.ts`.
- Display formatting uses `Intl.NumberFormat` and is treated as **rendering
  only**, never as a calculation input.

## Consequences

- Exact arithmetic, no rounding drift, trivially testable.
- `Int` (int4) caps amounts at ~2.1 billion minor units (~21M in major units
  for 2-decimal currencies). This is far beyond any realistic order/line total
  for the MVP, but aggregate financial sums should be reviewed if/when a full
  ledger is introduced (then migrate those columns to `BigInt` or `Decimal`).
- Parsing from user input uses string parsing (`parseDecimalToMinorUnits`) so
  no float is ever introduced at the boundary.
