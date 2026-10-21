import { describe, expect, it, beforeAll } from "vitest";
import { prisma } from "@/lib/db";
import { getPublicProductBySlug, listPublicProducts } from "@/lib/catalog/queries";

let publishedApprovedSlug: string;
let publishedPendingSlug: string;
let draftApprovedSlug: string;
let archivedSlug: string;

beforeAll(async () => {
  const suffix = Date.now();
  const user = await prisma.user.create({
    data: { email: `cat-${suffix}@test.local`, role: "BUYER" },
  });
  const merchant = await prisma.merchant.create({
    data: { ownerId: user.id, name: "Catalog Store", slug: `catalog-${suffix}`, status: "ACTIVE" },
  });

  const base = {
    merchantId: merchant.id,
    priceMinor: 5000,
    currency: "MAD",
  };

  const pub = await prisma.product.create({
    data: { ...base, name: "Visible", slug: `vis-${suffix}`, status: "PUBLISHED", moderationStatus: "APPROVED" },
  });
  publishedApprovedSlug = pub.slug;

  const pending = await prisma.product.create({
    data: { ...base, name: "Pending", slug: `pend-${suffix}`, status: "PUBLISHED", moderationStatus: "PENDING" },
  });
  publishedPendingSlug = pending.slug;

  const draft = await prisma.product.create({
    data: { ...base, name: "Draft", slug: `draft-${suffix}`, status: "DRAFT", moderationStatus: "APPROVED" },
  });
  draftApprovedSlug = draft.slug;

  const archived = await prisma.product.create({
    data: { ...base, name: "Archived", slug: `arch-${suffix}`, status: "ARCHIVED", moderationStatus: "APPROVED" },
  });
  archivedSlug = archived.slug;
});

describe("public catalog visibility (integration)", () => {
  it("exposes a published + approved product by slug", async () => {
    const result = await getPublicProductBySlug(publishedApprovedSlug);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data).not.toBeNull();
    expect(result.data!.name).toBe("Visible");
  });

  it("does NOT expose published but pending-moderation products", async () => {
    const result = await getPublicProductBySlug(publishedPendingSlug);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data).toBeNull();
  });

  it("does NOT expose draft products", async () => {
    const result = await getPublicProductBySlug(draftApprovedSlug);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data).toBeNull();
  });

  it("does NOT expose archived products", async () => {
    const result = await getPublicProductBySlug(archivedSlug);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data).toBeNull();
  });

  it("lists public products without exposing unpublished ones", async () => {
    const result = await listPublicProducts(1, 48);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const slugs = new Set(result.data.items.map((p) => p.slug));
    expect(slugs.has(publishedApprovedSlug)).toBe(true);
    expect(slugs.has(draftApprovedSlug)).toBe(false);
    expect(slugs.has(publishedPendingSlug)).toBe(false);
    expect(slugs.has(archivedSlug)).toBe(false);
  });
});
