/**
 * Merchant onboarding (KYC) + store profile Server Actions.
 *
 * Ownership always comes from the session, never from the client. A new store
 * is created in PENDING_REVIEW with an identity verification record; it is
 * only usable for selling once an admin approves it (status ACTIVE).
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
  ok?: boolean;
}

/** KYC application — creates the merchant in PENDING_REVIEW. */
export async function createMerchantAction(
  _prev: MerchantFormState,
  formData: FormData,
): Promise<MerchantFormState> {
  const ctx = await getAuthContext();
  if (!ctx) return { error: "You must be signed in." };

  if (await getSellerMerchant(ctx.userId)) {
    return { error: "You already have a store." };
  }

  const storeName = String(formData.get("storeName") ?? "").trim();
  const fullName = String(formData.get("fullName") ?? "").trim();
  const cinNumber = String(formData.get("cinNumber") ?? "").trim();
  const cinImageUrl = String(formData.get("cinImageUrl") ?? "").trim();

  const errors: Record<string, string> = {};
  if (!storeName) errors.storeName = "Indiquez le nom de votre boutique.";
  else if (storeName.length < 2) errors.storeName = "Le nom de la boutique fait au moins 2 caractères.";
  else if (storeName.length > 120) errors.storeName = "Le nom de la boutique fait 120 caractères au maximum.";
  if (!fullName) errors.fullName = "Indiquez votre nom complet.";
  if (!cinNumber) errors.cinNumber = "Indiquez le numéro de votre CIN.";
  if (!cinImageUrl) errors.cinImageUrl = "Envoyez une photo de votre CIN.";

  if (Object.keys(errors).length > 0) return { errors };

  const base = slugify(storeName) || FALLBACK_SLUG_BASE;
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
        name: storeName,
        slug,
        status: "PENDING_REVIEW",
      },
    });

    await prisma.merchantVerification.create({
      data: {
        merchantId: merchant.id,
        type: "IDENTITY",
        status: "PENDING",
        notes: JSON.stringify({ fullName, cinNumber }),
        documentUrl: cinImageUrl,
      },
    });

    await writeAuditLog({
      actorId: ctx.userId,
      action: "MERCHANT_KYC_SUBMITTED",
      entityType: "Merchant",
      entityId: merchant.id,
      metadata: { slug },
    });
  } catch {
    return { error: "Could not submit your application. Please try again." };
  }

  revalidatePath("/dashboard");
  redirect("/dashboard");
}

/** Store profile completion (only for APPROVED merchants). */
export async function updateMerchantProfileAction(
  _prev: MerchantFormState,
  formData: FormData,
): Promise<MerchantFormState> {
  const ctx = await getAuthContext();
  if (!ctx) return { error: "You must be signed in." };

  const merchant = await getSellerMerchant(ctx.userId);
  if (!merchant) return { error: "No store found." };
  if (merchant.status !== "ACTIVE") {
    return { error: "Your store must be approved before editing." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const logoImageUrl = String(formData.get("logoImageUrl") ?? "").trim();
  const coverImageUrl = String(formData.get("coverImageUrl") ?? "").trim();
  const operatingHours = String(formData.get("operatingHours") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const region = String(formData.get("region") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();

  const errors: Record<string, string> = {};
  if (!name) errors.name = "Store name is required.";
  else if (name.length < 2) errors.name = "Store name must be at least 2 characters.";
  else if (name.length > 120) errors.name = "Store name must be at most 120 characters.";
  if (description.length > 2000) errors.description = "Description must be at most 2000 characters.";

  if (Object.keys(errors).length > 0) return { errors };

  try {
    await prisma.merchant.update({
      where: { id: merchant.id },
      data: {
        name,
        description: description || null,
        logoImageUrl: logoImageUrl || null,
        coverImageUrl: coverImageUrl || null,
        operatingHours: operatingHours || null,
        city: city || null,
        region: region || null,
        phone: phone || null,
      },
    });

    await writeAuditLog({
      actorId: ctx.userId,
      action: "MERCHANT_PROFILE_UPDATED",
      entityType: "Merchant",
      entityId: merchant.id,
      metadata: { name },
    });
  } catch {
    return { error: "Could not save the profile. Please try again." };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/store");
  return { ok: true };
}

