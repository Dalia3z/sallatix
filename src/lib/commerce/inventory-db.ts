/**
 * Database-backed inventory operations (atomic under concurrency).
 *
 * These wrap the pure domain rules in PostgreSQL conditional UPDATEs so that
 * competing requests cannot oversell or double-release stock. Each mutation
 * also writes an auditable `inventory_movements` ledger row.
 *
 * `reserve` / `release` are meant to be called inside a Prisma interactive
 * transaction alongside the order mutation, so a failed order creation rolls
 * back the reservation and any ledger rows atomically.
 */
import type { Prisma } from "@/generated/prisma/client";

export type Tx = Prisma.TransactionClient;

/**
 * Atomically reserve `quantity` units. Returns true if the reservation
 * succeeded, false if there was not enough available stock (onHand - reserved).
 * The conditional UPDATE is a single atomic statement, so two concurrent
 * requests for the last unit can never both succeed.
 */
export async function reserveInventory(
  tx: Tx,
  inventoryItemId: string,
  quantity: number,
  referenceId: string,
): Promise<boolean> {
  const rows = await tx.$queryRaw<Array<{ id: string }>>`
    UPDATE inventory_items
    SET "reserved" = "reserved" + ${quantity}
    WHERE id = ${inventoryItemId} AND ("onHand" - "reserved") >= ${quantity}
    RETURNING id
  `;

  if (rows.length === 0) return false;

  await tx.inventoryMovement.create({
    data: {
      inventoryItemId,
      reason: "ORDER_RESERVATION",
      deltaOnHand: 0,
      deltaReserved: quantity,
      referenceId,
    },
  });
  return true;
}

/**
 * Atomically release `quantity` reserved units. Returns true if released, false
 * if there was nothing to release (already released) — which makes cancellation
 * idempotent and prevents releasing more stock than was reserved.
 */
export async function releaseInventory(
  tx: Tx,
  inventoryItemId: string,
  quantity: number,
  referenceId: string,
): Promise<boolean> {
  const rows = await tx.$queryRaw<Array<{ id: string }>>`
    UPDATE inventory_items
    SET "reserved" = "reserved" - ${quantity}
    WHERE id = ${inventoryItemId} AND "reserved" >= ${quantity}
    RETURNING id
  `;

  if (rows.length === 0) return false;

  await tx.inventoryMovement.create({
    data: {
      inventoryItemId,
      reason: "ORDER_RELEASE",
      deltaOnHand: 0,
      deltaReserved: -quantity,
      referenceId,
    },
  });
  return true;
}
