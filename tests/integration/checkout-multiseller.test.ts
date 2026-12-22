import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { createCheckout } from "@/lib/commerce/checkout-service";

const suffix = Date.now();
let buyerId: string;
let sellerAId: string;
let sellerBId: string;
let merchantAId: string;
let merchantBId: string;
let productAId: string;
let productBId: string;
let key: string;

beforeAll(async () => {
  const buyer = await prisma.user.create({
    data: { email: `ms-buyer-${suffix}@test.local`, role: "BUYER" },
  });
  buyerId = buyer.id;

  const sellerA = await prisma.user.create({
    data: { email: `ms-seller-a-${suffix}@test.local`, role: "SELLER" },
  });
  sellerAId = sellerA.id;
  const merchantA = await prisma.merchant.create({
    data: { ownerId: sellerA.id, name: "Seller A", slug: `ms-a-${suffix}`, status: "ACTIVE" },
  });
  merchantAId = merchantA.id;
  const productA = await prisma.product.create({
    data: {
      merchantId: merchantA.id,
      name: "Product A",
      slug: `ms-prod-a-${suffix}`,
      priceMinor: 1000,
      currency: "MAD",
      status: "PUBLISHED",
      moderationStatus: "APPROVED",
    },
  });
  productAId = productA.id;
  await prisma.inventoryItem.create({ data: { productId: productA.id, onHand: 10, reserved: 0 } });

  const sellerB = await prisma.user.create({
    data: { email: `ms-seller-b-${suffix}@test.local`, role: "SELLER" },
  });
  sellerBId = sellerB.id;
  const merchantB = await prisma.merchant.create({
    data: { ownerId: sellerB.id, name: "Seller B", slug: `ms-b-${suffix}`, status: "ACTIVE" },
  });
  merchantBId = merchantB.id;
  const productB = await prisma.product.create({
    data: {
      merchantId: merchantB.id,
      name: "Product B",
      slug: `ms-prod-b-${suffix}`,
      priceMinor: 2000,
      currency: "MAD",
      status: "PUBLISHED",
      moderationStatus: "APPROVED",
    },
  });
  productBId = productB.id;
  await prisma.inventoryItem.create({ data: { productId: productB.id, onHand: 10, reserved: 0 } });

  key = `ms-key-${suffix}`;
});

afterAll(async () => {
  await prisma.orderItem.deleteMany({ where: { order: { buyerId } } });
  await prisma.orderEvent.deleteMany({ where: { order: { buyerId } } });
  await prisma.order.deleteMany({ where: { buyerId } });
  await prisma.orderGroup.deleteMany({ where: { buyerId } });
  await prisma.address.deleteMany({ where: { userId: buyerId } });
  await prisma.cartItem.deleteMany({ where: { cart: { userId: buyerId } } });
  await prisma.cart.deleteMany({ where: { userId: buyerId } });
  await prisma.inventoryItem.deleteMany({
    where: { productId: { in: [productAId, productBId] } },
  });
  await prisma.productVariant.deleteMany({
    where: { productId: { in: [productAId, productBId] } },
  });
  await prisma.product.deleteMany({ where: { id: { in: [productAId, productBId] } } });
  await prisma.merchant.deleteMany({ where: { id: { in: [merchantAId, merchantBId] } } });
  await prisma.user.deleteMany({ where: { id: { in: [buyerId, sellerAId, sellerBId] } } });
});

const SHIPPING = {
  recipientName: "Buyer",
  phone: "0600000000",
  email: "buyer@example.test",
  line1: "Street",
  city: "Casablanca",
};

describe("multi-seller checkout (integration)", () => {
  let cart: { id: string };

  it("creates one order group with one child order per seller", async () => {
    cart = await prisma.cart.create({ data: { userId: buyerId } });
    await prisma.cartItem.create({
      data: { cartId: cart.id, productId: productAId, variantId: null, quantity: 2 },
    });
    await prisma.cartItem.create({
      data: { cartId: cart.id, productId: productBId, variantId: null, quantity: 1 },
    });

    const result = await createCheckout({
      buyerId,
      cartId: cart.id,
      shipping: SHIPPING,
      idempotencyKey: key,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const group = await prisma.orderGroup.findUnique({
      where: { id: result.groupId },
      include: { orders: { include: { items: true } } },
    });
    expect(group).not.toBeNull();
    expect(group!.orders).toHaveLength(2);

    const merchantIds = new Set(group!.orders.map((o) => o.merchantId));
    expect(merchantIds.has(merchantAId)).toBe(true);
    expect(merchantIds.has(merchantBId)).toBe(true);

    // 1000*2 + 2000*1 = 4000
    expect(group!.totalMinor).toBe(4000);

    const invA = await prisma.inventoryItem.findFirst({ where: { productId: productAId } });
    expect(invA!.reserved).toBe(2);
    const invB = await prisma.inventoryItem.findFirst({ where: { productId: productBId } });
    expect(invB!.reserved).toBe(1);

    // Cart is cleared after checkout.
    expect(await prisma.cartItem.count({ where: { cartId: cart.id } })).toBe(0);
  });

  it("is idempotent with the same key (no new group, no double reservation)", async () => {
    const result = await createCheckout({
      buyerId,
      cartId: cart.id,
      shipping: SHIPPING,
      idempotencyKey: key,
    });
    expect(result.ok).toBe(true);

    const groups = await prisma.orderGroup.count({ where: { buyerId } });
    expect(groups).toBe(1);

    const invA = await prisma.inventoryItem.findFirst({ where: { productId: productAId } });
    expect(invA!.reserved).toBe(2);
  });
});
