/**
 * Taking ownership of a store whose owner account is a leftover test fixture.
 *
 * Ownership always comes from the session, never from the client: the store is
 * resolved on the server, re-checked inside the transaction, and only moved
 * while its current owner is still a fixture account. The slug is never
 * touched, so no existing product or store URL changes.
 */
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { writeAuditLog } from "@/lib/auth/audit";
import { getAuthContext } from "@/lib/auth/authorize";
import { getSellerMerchant } from "@/lib/auth/seller";
import { findClaimableStore, isFixtureEmail } from "./claimable-store";

export interface ClaimStoreState {
  error?: string;
}

const NAME_MIN = 2;
const NAME_MAX = 120;

export async function claimStoreAction(
  _prev: ClaimStoreState,
  formData: FormData,
): Promise<ClaimStoreState> {
  const ctx = await getAuthContext();
  if (!ctx) return { error: "You must be signed in." };

  if (await getSellerMerchant(ctx.userId)) {
    return { error: "Your account already has a store." };
  }

  const store = await findClaimableStore();
  if (!store) {
    return { error: "There is no unlinked store to take over right now." };
  }

  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Store name is required." };
  if (name.length < NAME_MIN || name.length > NAME_MAX) {
    return { error: `Store name must be ${NAME_MIN} to ${NAME_MAX} characters.` };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const current = await tx.merchant.findUnique({
        where: { id: store.id },
        select: { ownerId: true, owner: { select: { email: true } } },
      });
      // Claimable only while the owner is still a fixture account, and only by
      // the one request that changes it: updateMany filters on the old owner.
      if (!current || !isFixtureEmail(current.owner.email)) {
        throw new Error("not-claimable");
      }
      const moved = await tx.merchant.updateMany({
        where: { id: store.id, ownerId: current.ownerId },
        data: { ownerId: ctx.userId, name },
      });
      if (moved.count !== 1) throw new Error("not-claimable");

      await tx.merchantSettings.upsert({
        where: { merchantId: store.id },
        update: {},
        create: {
          merchantId: store.id,
          currency: "MAD",
          serviceArea: ["MA"],
          codEnabled: true,
        },
      });

      // A buyer becomes the seller of the store they just took over. Any other
      // role (admin, carrier) keeps its role: the store does not demote anyone.
      if (ctx.role === "BUYER") {
        await tx.user.update({
          where: { id: ctx.userId },
          data: { role: "SELLER" },
        });
      }
    });
  } catch {
    return { error: "Could not link the store to your account. Please try again." };
  }

  await writeAuditLog({
    actorId: ctx.userId,
    action: "MERCHANT_CLAIMED",
    entityType: "Merchant",
    entityId: store.id,
    metadata: { previousOwnerEmail: store.ownerEmail, name },
  });

  revalidatePath("/");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/store");
  revalidatePath("/dashboard/onboarding");
  redirect("/dashboard/store");
}
