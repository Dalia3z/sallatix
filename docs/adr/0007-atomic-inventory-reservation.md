# ADR-0007: Atomic inventory reservation via conditional UPDATE

- **Status:** Accepted
- **Date:** 2026-10-21

## Context

Checkout must reserve inventory safely under concurrent requests: if two buyers
request the final available unit simultaneously, only one may succeed. Pure
domain functions (read-available-then-write) are not sufficient because two
transactions can both read the same available quantity before either writes.

## Decision

Reserve and release inventory with **single-statement conditional UPDATEs**
inside a Prisma interactive transaction, alongside the order mutation:

```sql
UPDATE inventory_items
SET "reserved" = "reserved" + $qty
WHERE id = $id AND ("onHand" - "reserved") >= $qty
RETURNING id;
```

- Zero returned rows ⇒ insufficient stock (no reservation).
- The row lock taken by the UPDATE serializes competing writers, so two
  concurrent requests for the last unit cannot both succeed.
- Release is the mirror image with `"reserved" >= $qty`, making cancellation
  idempotent (a second release affects zero rows).
- Order creation, item snapshot, address, and the reservation all run in one
  `prisma.$transaction`, so a failure rolls back the reservation and its
  `inventory_movements` ledger row atomically.

## Consequences

- Concurrency safety is proven by a real PostgreSQL integration test that runs
  10 competing reservations against 3 units and asserts exactly 3 succeed and
  `reserved` never exceeds `onHand`.
- The domain module remains the pure source of rules; `inventory-db.ts` is the
  persistence adapter.
- Raw SQL is scoped to this one adapter; everything else uses the typed client.
