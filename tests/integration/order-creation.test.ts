import { describe, expect, it, beforeAll } from "vitest";
import { prisma } from "@/lib/db";
import { reserveInventory } from "@/lib/commerce/inventory-db";
import { multiplyByQuantity } from "@/lib/domain/money";

let merchantId: string;
let productId: string;
let inventoryId: string;
let buyerId: string;

beforeAll(async () => {
  const suffix = Date.now();
  const owner = await prisma.user.create({ data: { email: `oc-${suffix}@test.local`, role: "BUYER" } });
  const merchant = await prisma.merchant.create({
    data: { ownerId: owner.id, name: "Order Store", slug: `order-store-${suffix}`, status: "ACTIVE" },
  });
  merchantId = merchant.id;

  const product = await prisma.product.create({
    data: {
      merchantId: merchant.id,
      name: "Checkout Product",
      slug: `order-prod-${suffix}`,
      sku: "SKU-1",
      priceMinor: 2990,
      currency: "MAD",
      status: "PUBLISHED",
      moderationStatus: "APPROVED",
    },
  });
  productId = product.id;

  const inv = await prisma.inventoryItem.create({ data: { productId: product.id, onHand: 10, reserved: 0 } });
  inventoryId = inv.id;

  buyerId = owner.id;
});

describe("order creation (integration)", () => {
  it("creates an order, item snapshot, and reservation atomically", async () => {
    const product = await prisma.product.findUniqueOrThrow({ where: { id: productId } });
    const quantity = 2;
    const subtotal = multiplyByQuantity(
      { amountMinor: product.priceMinor, currency: product.currency },
      quantity,
    ).amountMinor;

    const orderId = await prisma.$transaction(async (tx) => {
      const reserved = await reserveInventory(tx, inventoryId, quantity, "REF-TEST");
      if (!reserved) throw new Error("expected reservation to succeed");

      const address = await tx.address.create({
        data: { userId: buyerId, recipientName: "Buyer", phone: "0600000000", line1: "Street", city: "Casablanca", countryCode: "MA" },
      });

      const order = await tx.order.create({
        data: {
          reference: `ORD-TEST-${Date.now()}`,
          buyerId,
          merchantId,
          status: "PENDING_CONFIRMATION",
          paymentState: "PENDING",
          paymentMethod: "CASH_ON_DELIVERY",
          currency: product.currency,
          subtotalMinor: subtotal,
          discountMinor: 0,
          deliveryFeeMinor: 0,
          totalMinor: subtotal,
          shippingAddressId: address.id,
        },
      });

      await tx.orderItem.create({
        data: {
          orderId: order.id,
          productId: product.id,
          nameSnapshot: product.name,
          skuSnapshot: product.sku,
          unitPriceMinor: product.priceMinor,
          currency: product.currency,
          quantity,
          lineTotalMinor: subtotal,
        },
      });

      await tx.orderEvent.create({
        data: { orderId: order.id, type: "ORDER_CREATED", previousState: null, newState: "PENDING_CONFIRMATION", source: "BUYER", actorId: buyerId },
      });

      return order.id;
    });

    const order = await prisma.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { items: true },
    });
    expect(order.subtotalMinor).toBe(2990 * 2);
    expect(order.totalMinor).toBe(2990 * 2);
    expect(order.items[0]!.nameSnapshot).toBe("Checkout Product");
    expect(order.items[0]!.quantity).toBe(2);
    expect(order.items[0]!.lineTotalMinor).toBe(2990 * 2);

    const inv = await prisma.inventoryItem.findUnique({ where: { id: inventoryId } });
    expect(inv!.reserved).toBe(2);

    const events = await prisma.orderEvent.findMany({ where: { orderId } });
    expect(events.some((e) => e.type === "ORDER_CREATED")).toBe(true);
  });
});
