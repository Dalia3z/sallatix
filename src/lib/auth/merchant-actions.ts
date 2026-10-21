/**
 * Merchant onboarding Server Action.
 *
 * Creates a Merchant owned by the authenticated user. Merchant ownership is the
 * basis for seller authorization; a user remains a buyer while owning a store.
 * The owner id is taken from the session, never from the client.
 */
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { FALLBACK_SLUG_BASE, randomSlugSuffix, slugify } from "@/lib/slug";
import { writeAuditLog } from "./audit";
import { getAuthContext } from "./authorize";
import { getSellerMerchant } from "./seller";

export interface MerchantFormState {
  error?: string;
  errors?: Record<string, string>;
}

export async function createMerchantAction(
  _prev: MerchantFormState,
  formData: FormData,
): Promise<MerchantFormState> {
  const ctx = await getAuthContext();
  if (!ctx) return { error: "You must be signed in." };

  if (await getSellerMerchant(ctx.userId)) {
    return { error: "You already have a store." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  const errors: Record<string, string> = {};
  if (!name) errors.name = "Store name is required.";
  else if (name.length < 2) errors.name = "Store name must be at least 2 characters.";
  else if (name.length > 120) errors.name = "Store name must be at most 120 characters.";
  if (description.length > 2000) errors.description = "Description must be at most 2000 characters.";

  if (Object.keys(errors).length > 0) return { errors };

  const base = slugify(name) || FALLBACK_SLUG_BASE;
  let slug = base;
  let attempts = 0;
  while (await prisma.merchant.findUnique({ where: { slug } })) {
    slug = `${base}-${randomSlugSuffix()}`;
    attempts += 1;
    if (attempts > 5) break;
  }

  try {
    const merchant = await prisma.merchant.create({
      data: {
        ownerId: ctx.userId,
        name,
        slug,
        description: description || null,
        // Self-service activation for the MVP slice. Formal identity/business
        // verification is a separate, deferred workflow.
        status: "ACTIVE",
      },
    });

    await writeAuditLog({
      actorId: ctx.userId,
      action: "MERCHANT_CREATED",
      entityType: "Merchant",
      entityId: merchant.id,
      metadata: { slug },
    });
  } catch {
    return { error: "Could not create the store. Please try again." };
  }

  revalidatePath("/dashboard");
  redirect("/dashboard/products/new");
}
