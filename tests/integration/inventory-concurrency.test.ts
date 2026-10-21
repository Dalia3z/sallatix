import { describe, expect, it, beforeAll } from "vitest";
import { prisma } from "@/lib/db";
import { releaseInventory, reserveInventory } from "@/lib/commerce/inventory-db";

let inventoryId: string;

beforeAll(async () => {
  const suffix = Date.now();
  const user = await prisma.user.create({ data: { email: `inv-${suffix}@test.local`, role: "BUYER" } });
  const merchant = await prisma.merchant.create({
    data: { ownerId: user.id, name: "Inventory Store", slug: `inv-store-${suffix}`, status: "ACTIVE" },
  });
  const product = await prisma.product.create({
    data: { merchantId: merchant.id, name: "Stock Product", slug: `inv-prod-${suffix}`, priceMinor: 1000, currency: "MAD" },
  });
  const inv = await prisma.inventoryItem.create({ data: { productId: product.id, onHand: 3, reserved: 0 } });
  inventoryId = inv.id;
});

describe("inventory reservation (integration)", () => {
  it("reserves stock and writes a movement", async () => {
    const ok = await prisma.$transaction(async (tx) =>
      reserveInventory(tx, inventoryId, 1, "ref-1"),
    );
    expect(ok).toBe(true);
    const inv = await prisma.inventoryItem.findUnique({ where: { id: inventoryId } });
    expect(inv!.reserved).toBe(1);
  });

  it("rejects a reservation beyond available stock", async () => {
    const ok = await prisma.$transaction(async (tx) =>
      reserveInventory(tx, inventoryId, 100, "ref-2"),
    );
    expect(ok).toBe(false);
  });

  it("release is idempotent (no double release)", async () => {
    const first = await prisma.$transaction(async (tx) =>
      releaseInventory(tx, inventoryId, 1, "ref-1"),
    );
    expect(first).toBe(true);
    const second = await prisma.$transaction(async (tx) =>
      releaseInventory(tx, inventoryId, 1, "ref-1"),
    );
    expect(second).toBe(false);
    const inv = await prisma.inventoryItem.findUnique({ where: { id: inventoryId } });
    expect(inv!.reserved).toBe(0);
  });

  it("failed transaction rolls back the reservation and its movement", async () => {
    const before = await prisma.inventoryMovement.count({ where: { inventoryItemId: inventoryId } });
    try {
      await prisma.$transaction(async (tx) => {
        await reserveInventory(tx, inventoryId, 2, "rollback-ref");
        throw new Error("simulated failure");
      });
    } catch {
      /* expected */
    }
    const inv = await prisma.inventoryItem.findUnique({ where: { id: inventoryId } });
    expect(inv!.reserved).toBe(0);
    const after = await prisma.inventoryMovement.count({ where: { inventoryItemId: inventoryId } });
    expect(after).toBe(before);
  });

  it("competing reservations never oversell limited stock", async () => {
    // Reset to a known state: onHand=3, reserved=0.
    await prisma.inventoryItem.update({ where: { id: inventoryId }, data: { onHand: 3, reserved: 0 } });
    await prisma.inventoryMovement.deleteMany({ where: { inventoryItemId: inventoryId } });

    const results = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        prisma.$transaction(async (tx) => reserveInventory(tx, inventoryId, 1, `race-${i}`)),
      ),
    );

    const succeeded = results.filter(Boolean).length;
    expect(succeeded).toBe(3); // exactly the available 3 units

    const inv = await prisma.inventoryItem.findUnique({ where: { id: inventoryId } });
    expect(inv!.reserved).toBe(3); // never exceeds on-hand
  });
});
