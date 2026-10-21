/**
 * Seller authorization (server-side).
 *
 * A seller is a user who owns a Merchant record. A user remains a buyer while
 * holding a seller account — these identities are not mutually exclusive. Every
 * seller-specific read/write must filter by the owned merchant id on the server;
 * a seller can never access another seller's records by changing an id.
 */
import { prisma } from "@/lib/db";
import { getAuthContext } from "./authorize";

export interface SellerMerchant {
  id: string;
  name: string;
  slug: string;
  status: string;
}

export async function getSellerMerchant(
  userId: string,
): Promise<SellerMerchant | null> {
  const merchant = await prisma.merchant.findUnique({
    where: { ownerId: userId },
    select: { id: true, name: true, slug: true, status: true },
  });
  if (!merchant || merchant.status === "SUSPENDED") return null;
  return merchant;
}

export type SellerGuardResult =
  | { status: "ok"; merchant: SellerMerchant }
  | { status: "unauthenticated" }
  | { status: "no-merchant" };

export async function guardSellerPage(): Promise<SellerGuardResult> {
  const ctx = await getAuthContext();
  if (!ctx) return { status: "unauthenticated" };
  const merchant = await getSellerMerchant(ctx.userId);
  if (!merchant) return { status: "no-merchant" };
  return { status: "ok", merchant };
}
