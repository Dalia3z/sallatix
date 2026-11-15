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
    salePrice: String(formData.get("salePrice") ?? ""),
    currency: String(formData.get("currency") ?? "MAD"),
    categoryId: formData.get("categoryId")
      ? String(formData.get("categoryId"))
      : null,
    condition: String(formData.get("condition") ?? "NEW"),
    sku: String(formData.get("sku") ?? ""),
    stock: String(formData.get("stock") ?? ""),
    weightGrams: String(formData.get("weightGrams") ?? ""),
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

  const d = validation.data;
  const imageUrl = String(formData.get("imageUrl") ?? "").trim();
  const uploadedUrls = formData
    .getAll("imageUrls")
    .map((v) => String(v).trim())
    .filter(Boolean);

  try {
    const product = await prisma.$transaction(async (tx) => {
      const p = await tx.product.create({
        data: {
          merchantId: merchant.id,
          name: d.name,
          slug,
          description: d.description,
          brand: d.brand,
          priceMinor: d.priceMinor,
          salePriceMinor: d.salePriceMinor,
          currency: d.currency,
          categoryId: d.categoryId,
          condition: d.condition,
          sku: d.sku,
          weightGrams: d.weightGrams,
          status: d.status,
          // New content always starts in the moderation queue, even if published.
          moderationStatus: "PENDING",
        },
      });

      await tx.inventoryItem.create({
        data: {
          productId: p.id,
          sku: d.sku,
          onHand: d.stock,
          reserved: 0,
          lowStockThreshold: 5,
        },
      });

      const imageUrls =
        uploadedUrls.length > 0
          ? uploadedUrls
          : [imageUrl || `https://picsum.photos/seed/${slug}/800/800`];

      for (const [i, url] of imageUrls.entries()) {
        await tx.productImage.create({
          data: {
            productId: p.id,
            objectKey: url,
            altText: d.name,
            position: i,
            isPrimary: i === 0,
          },
        });
      }

      return p;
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
