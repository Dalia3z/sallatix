import { describe, expect, it, beforeAll } from "vitest";
import { prisma } from "@/lib/db";
import { getSellerProduct, listSellerProducts } from "@/lib/catalog/queries";

let merchantAId: string;
let merchantBId: string;
let productBId: string;

beforeAll(async () => {
  const suffix = Date.now();
  const userA = await prisma.user.create({
    data: { email: `a-${suffix}@test.local`, role: "BUYER" },
  });
  const userB = await prisma.user.create({
    data: { email: `b-${suffix}@test.local`, role: "BUYER" },
  });

  const merchantA = await prisma.merchant.create({
    data: { ownerId: userA.id, name: "Store A", slug: `store-a-${suffix}`, status: "ACTIVE" },
  });
  const merchantB = await prisma.merchant.create({
    data: { ownerId: userB.id, name: "Store B", slug: `store-b-${suffix}`, status: "ACTIVE" },
  });
  merchantAId = merchantA.id;
  merchantBId = merchantB.id;

  await prisma.product.create({
    data: {
      merchantId: merchantA.id,
      name: "A-only product",
      slug: `a-prod-${suffix}`,
      priceMinor: 1000,
      currency: "MAD",
    },
  });
  const productB = await prisma.product.create({
    data: {
      merchantId: merchantB.id,
      name: "B-only product",
      slug: `b-prod-${suffix}`,
      priceMinor: 2000,
      currency: "MAD",
    },
  });
  productBId = productB.id;
});

describe("seller tenant isolation (integration)", () => {
  it("lists only the calling merchant's products", async () => {
    const result = await listSellerProducts(merchantAId);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.length).toBe(1);
    expect(result.data[0]!.name).toBe("A-only product");
  });

  it("returns null when one seller fetches another seller's product by id", async () => {
    const result = await getSellerProduct(merchantAId, productBId);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data).toBeNull();
  });

  it("returns the product when the owner fetches it by id", async () => {
    const result = await getSellerProduct(merchantBId, productBId);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data).not.toBeNull();
    expect(result.data!.name).toBe("B-only product");
  });
});
