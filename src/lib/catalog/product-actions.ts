/**
 * Server Actions for seller product management.
 *
 * Every action re-checks authentication and merchant ownership server-side. A
 * seller can only create products under their own merchant id; the client never
 * supplies the merchant id.
 */
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getAuthContext } from "@/lib/auth/authorize";
import { getSellerMerchant } from "@/lib/auth/seller";
import { writeAuditLog } from "@/lib/auth/audit";
import { FALLBACK_SLUG_BASE, randomSlugSuffix, slugify } from "@/lib/slug";
import { validateProductInput } from "./product-validation";

export interface ProductFormState {
  error?: string;
  errors?: Record<string, string>;
}

export async function createProductAction(
  _prev: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  const ctx = await getAuthContext();
  if (!ctx) return { error: "You must be signed in to create a product." };

  const merchant = await getSellerMerchant(ctx.userId);
  if (!merchant) {
    return { error: "You do not have an active merchant account." };
  }

  const validation = validateProductInput({
    name: String(formData.get("name") ?? ""),
    description: String(formData.get("description") ?? ""),
    brand: String(formData.get("brand") ?? ""),
    price: String(formData.get("price") ?? ""),
    currency: String(formData.get("currency") ?? "MAD"),
    categoryId: formData.get("categoryId")
      ? String(formData.get("categoryId"))
      : null,
    publish: formData.get("publish") === "true",
  });

  if (!validation.ok) {
    return { errors: validation.errors };
  }

  // Generate a unique slug server-side.
  const base = slugify(validation.data.name) || FALLBACK_SLUG_BASE;
  let slug = base;
  let attempts = 0;
  while (await prisma.product.findUnique({ where: { slug } })) {
    slug = `${base}-${randomSlugSuffix()}`;
    attempts += 1;
    if (attempts > 5) break;
  }

  try {
    const product = await prisma.product.create({
      data: {
        merchantId: merchant.id,
        name: validation.data.name,
        slug,
        description: validation.data.description,
        brand: validation.data.brand,
        priceMinor: validation.data.priceMinor,
        currency: validation.data.currency,
        categoryId: validation.data.categoryId,
        status: validation.data.status,
        // New content always starts in the moderation queue, even if published.
        moderationStatus: "PENDING",
      },
    });

    await writeAuditLog({
      actorId: ctx.userId,
      action: "PRODUCT_CREATED",
      entityType: "Product",
      entityId: product.id,
      metadata: { slug, merchantId: merchant.id },
    });
  } catch {
    return { error: "Could not save the product. Please try again." };
  }

  revalidatePath("/dashboard/products");
  redirect("/dashboard/products");
}
