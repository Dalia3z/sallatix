import { describe, expect, it, beforeAll } from "vitest";
import { prisma } from "@/lib/db";
import {
  getBuyerOrder,
  getSellerOrder,
  listBuyerOrders,
  listSellerOrders,
} from "@/lib/commerce/order-queries";

let buyerA: string;
let buyerB: string;
let merchantId: string;
let merchantBId: string;
let orderA: string;
let orderB: string;

beforeAll(async () => {
  const suffix = Date.now();
  const userA = await prisma.user.create({ data: { email: `ba-${suffix}@test.local`, role: "BUYER" } });
  const userB = await prisma.user.create({ data: { email: `bb-${suffix}@test.local`, role: "BUYER" } });
  buyerA = userA.id;
  buyerB = userB.id;

  const owner = await prisma.user.create({ data: { email: `mo-${suffix}@test.local`, role: "BUYER" } });
  const merchant = await prisma.merchant.create({
    data: { ownerId: owner.id, name: "Isolation Store", slug: `iso-store-${suffix}`, status: "ACTIVE" },
  });
  merchantId = merchant.id;

  const ownerB = await prisma.user.create({ data: { email: `mb-${suffix}@test.local`, role: "BUYER" } });
  const merchantB = await prisma.merchant.create({
    data: { ownerId: ownerB.id, name: "Other Store", slug: `other-store-${suffix}`, status: "ACTIVE" },
  });
  merchantBId = merchantB.id;

  const orderAData = await prisma.order.create({
    data: { reference: `ORD-A-${suffix}`, buyerId: buyerA, merchantId, status: "PENDING_CONFIRMATION", paymentMethod: "CASH_ON_DELIVERY", currency: "MAD", subtotalMinor: 100, totalMinor: 100 },
  });
  orderA = orderAData.id;

  const orderBData = await prisma.order.create({
    data: { reference: `ORD-B-${suffix}`, buyerId: buyerB, merchantId, status: "PENDING_CONFIRMATION", paymentMethod: "CASH_ON_DELIVERY", currency: "MAD", subtotalMinor: 200, totalMinor: 200 },
  });
  orderB = orderBData.id;
});

describe("order tenant isolation (integration)", () => {
  it("lists only the calling buyer's orders", async () => {
    const result = await listBuyerOrders(buyerA);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.every((o) => o.id === orderA)).toBe(true);
    expect(result.data.length).toBe(1);
  });

  it("buyer A cannot fetch buyer B's order", async () => {
    const result = await getBuyerOrder(buyerA, orderB);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data).toBeNull();
  });

  it("seller sees orders for their merchant only", async () => {
    const result = await listSellerOrders(merchantId);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.length).toBe(2); // both orders belong to this merchant
  });

  it("another merchant cannot fetch the order", async () => {
    const result = await getSellerOrder(merchantBId, orderA);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data).toBeNull();
  });

  it("the owning merchant can fetch the order", async () => {
    const result = await getSellerOrder(merchantId, orderA);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data).not.toBeNull();
    expect(result.data!.id).toBe(orderA);
  });
});
