import { describe, expect, it, beforeAll } from "vitest";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { authenticate } from "@/lib/auth/login";
import { getSellerMerchant } from "@/lib/auth/seller";

const EMAIL = `auth-${Date.now()}@test.local`;

beforeAll(async () => {
  await prisma.user.deleteMany({ where: { email: EMAIL } });
  const passwordHash = await hashPassword("correct-password-123");
  await prisma.user.create({
    data: { email: EMAIL, passwordHash, role: "BUYER" },
  });
});

describe("authenticate (integration)", () => {
  it("returns the user for correct credentials", async () => {
    const user = await authenticate(EMAIL, "correct-password-123");
    expect(user).not.toBeNull();
    expect(user!.id).toBeTruthy();
  });

  it("returns null for a wrong password", async () => {
    expect(await authenticate(EMAIL, "wrong-password-999")).toBeNull();
  });

  it("returns null for an unknown email", async () => {
    expect(await authenticate(`nobody-${Date.now()}@test.local`, "whatever-123")).toBeNull();
  });

  it("returns null for an inactive user", async () => {
    const email = `inactive-${Date.now()}@test.local`;
    const passwordHash = await hashPassword("correct-password-123");
    await prisma.user.create({
      data: { email, passwordHash, role: "BUYER", status: "SUSPENDED" },
    });
    expect(await authenticate(email, "correct-password-123")).toBeNull();
  });
});

describe("getSellerMerchant (integration)", () => {
  it("returns null for a user without a merchant", async () => {
    const user = await prisma.user.create({
      data: { email: `nom-${Date.now()}@test.local`, role: "BUYER" },
    });
    expect(await getSellerMerchant(user.id)).toBeNull();
  });

  it("returns the owned merchant for a seller", async () => {
    const user = await prisma.user.create({
      data: { email: `seller-${Date.now()}@test.local`, role: "BUYER" },
    });
    const merchant = await prisma.merchant.create({
      data: {
        ownerId: user.id,
        name: "Owner Store",
        slug: `owner-${Date.now()}`,
        status: "ACTIVE",
      },
    });
    const found = await getSellerMerchant(user.id);
    expect(found).not.toBeNull();
    expect(found!.id).toBe(merchant.id);
  });
});
