import { describe, expect, it, beforeAll } from "vitest";
import { prisma } from "@/lib/db";
import { moderateProduct } from "@/lib/catalog/moderation-service";

let adminId: string;
let productId: string;

beforeAll(async () => {
  const suffix = Date.now();
  const admin = await prisma.user.create({ data: { email: `mod-${suffix}@test.local`, role: "SUPER_ADMIN" } });
  adminId = admin.id;

  const owner = await prisma.user.create({ data: { email: `mo-${suffix}@test.local`, role: "BUYER" } });
  const merchant = await prisma.merchant.create({
    data: { ownerId: owner.id, name: "Mod Store", slug: `mod-store-${suffix}`, status: "ACTIVE" },
  });

  const product = await prisma.product.create({
    data: {
      merchantId: merchant.id,
      name: "Pending Product",
      slug: `mod-prod-${suffix}`,
      priceMinor: 5000,
      currency: "MAD",
      status: "PUBLISHED",
      moderationStatus: "PENDING",
    },
  });
  productId = product.id;
});

describe("product moderation (integration)", () => {
  it("approves a pending product and writes moderation + audit records", async () => {
    const result = await moderateProduct(adminId, productId, "APPROVE");
    expect(result.error).toBeUndefined();

    const product = await prisma.product.findUniqueOrThrow({ where: { id: productId } });
    expect(product.moderationStatus).toBe("APPROVED");

    const records = await prisma.productModerationRecord.findMany({ where: { productId } });
    expect(records.some((r) => r.status === "APPROVED")).toBe(true);

    const audit = await prisma.auditLog.findFirst({
      where: { action: "PRODUCT_APPROVE", entityId: productId },
    });
    expect(audit).not.toBeNull();
  });

  it("rejects approving an already-approved product", async () => {
    const result = await moderateProduct(adminId, productId, "APPROVE");
    expect(result.error).toContain("not awaiting moderation");
  });

  it("suspends a published + approved product", async () => {
    const result = await moderateProduct(adminId, productId, "SUSPEND");
    expect(result.error).toBeUndefined();

    const product = await prisma.product.findUniqueOrThrow({ where: { id: productId } });
    expect(product.status).toBe("ARCHIVED");
    expect(product.moderationStatus).toBe("FLAGGED");
  });

  it("requires a reason to reject", async () => {
    const other = await prisma.product.create({
      data: {
        merchantId: (await prisma.product.findUniqueOrThrow({ where: { id: productId } })).merchantId,
        name: "Reject Me",
        slug: `reject-${Date.now()}`,
        priceMinor: 100,
        currency: "MAD",
        moderationStatus: "PENDING",
      },
    });
    const result = await moderateProduct(adminId, other.id, "REJECT");
    expect(result.error).toContain("reason is required");
  });

  it("rejects a product with a recorded reason", async () => {
    const other = await prisma.product.create({
      data: {
        merchantId: (await prisma.product.findUniqueOrThrow({ where: { id: productId } })).merchantId,
        name: "Reject Me 2",
        slug: `reject2-${Date.now()}`,
        priceMinor: 100,
        currency: "MAD",
        moderationStatus: "PENDING",
      },
    });
    const result = await moderateProduct(adminId, other.id, "REJECT", "Misleading title");
    expect(result.error).toBeUndefined();

    const product = await prisma.product.findUniqueOrThrow({ where: { id: other.id } });
    expect(product.moderationStatus).toBe("REJECTED");
  });
});
