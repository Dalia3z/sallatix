/**
 * A store that belongs to nobody real.
 *
 * The integration-test suite creates merchants owned by fixture accounts on the
 * reserved test domains below. If such a merchant ends up holding the real
 * catalogue, nobody can sign in as its owner: the store settings never open,
 * the name cannot be changed, and the orders cannot be seen. This module finds
 * that store so the dashboard can offer the one action that repairs it, a
 * signed-in person taking ownership of it.
 */
import { prisma } from "@/lib/db";

/** The reserved domains this project's fixtures use (see tests/integration). */
export const FIXTURE_EMAIL_SUFFIXES = ["@test.local", "@example.test"] as const;

export function isFixtureEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const lower = email.trim().toLowerCase();
  return FIXTURE_EMAIL_SUFFIXES.some((suffix) => lower.endsWith(suffix));
}

export interface ClaimableStore {
  id: string;
  name: string;
  slug: string;
  productCount: number;
  ownerEmail: string;
}

interface ClaimableStoreRow {
  id: string;
  name: string;
  slug: string;
  createdAt: Date;
  owner: { email: string };
  _count: { products: number };
}

/**
 * The single store worth offering: an ACTIVE merchant, owned by a fixture
 * account that has no password at all (so nobody can sign in as it), which is
 * actually selling something. Returns null when there is none, so the dashboard
 * keeps its normal onboarding path.
 */
export async function findClaimableStore(): Promise<ClaimableStore | null> {
  let merchants: ClaimableStoreRow[];
  try {
    merchants = await prisma.merchant.findMany({
      where: {
        status: "ACTIVE",
        OR: FIXTURE_EMAIL_SUFFIXES.map((suffix) => ({
          owner: {
            email: { endsWith: suffix, mode: "insensitive" as const },
            // No password means the account cannot be signed into at all.
            passwordHash: null,
          },
        })),
      },
      select: {
        id: true,
        name: true,
        slug: true,
        createdAt: true,
        owner: { select: { email: true } },
        _count: { select: { products: true } },
      },
      orderBy: { createdAt: "asc" },
      take: 25,
    });
  } catch {
    // A recovery path must never be the reason a page fails: with no answer,
    // the dashboard keeps its ordinary onboarding route.
    return null;
  }

  const selling = merchants.filter((merchant) => merchant._count.products > 0);
  if (selling.length === 0) return null;

  // The store carrying the live catalogue is the one to offer; the biggest wins.
  selling.sort(
    (a, b) =>
      b._count.products - a._count.products ||
      a.createdAt.getTime() - b.createdAt.getTime(),
  );
  const chosen = selling[0]!;

  // What the panel shows is what buyers can actually see on the storefront.
  const published = await prisma.product.count({
    where: {
      merchantId: chosen.id,
      status: "PUBLISHED",
      moderationStatus: "APPROVED",
    },
  });

  return {
    id: chosen.id,
    name: chosen.name,
    slug: chosen.slug,
    productCount: published,
    ownerEmail: chosen.owner.email,
  };
}
