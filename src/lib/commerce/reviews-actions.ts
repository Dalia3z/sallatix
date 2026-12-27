"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getAuthContext } from "@/lib/auth/authorize";
import { getT } from "@/lib/i18n";
import { requestLocale } from "@/lib/i18n/request";

interface ReviewState {
  ok?: boolean;
  error?: string;
}

/** Create a product review (verified purchase, 1–5 stars). */
export async function createReviewAction(
  _prev: ReviewState,
  formData: FormData,
): Promise<ReviewState> {
  const t = getT(await requestLocale());
  const ctx = await getAuthContext();
  if (!ctx) return { error: t.errors.reviewSignIn };

  const productId = String(formData.get("productId") ?? "");
  const slug = String(formData.get("slug") ?? "");
  const rating = Number(String(formData.get("rating") ?? ""));
  const title = String(formData.get("title") ?? "").trim() || undefined;
  const body = String(formData.get("body") ?? "").trim();

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { error: t.errors.reviewRating };
  }
  if (!body) return { error: t.errors.reviewBody };

  // Verified purchase: the buyer must have an order containing this product.
  const orderItem = await prisma.orderItem.findFirst({
    where: { productId, order: { buyerId: ctx.userId } },
    select: { orderId: true },
  });
  if (!orderItem) {
    return { error: t.errors.reviewPurchase };
  }

  const existing = await prisma.review.findUnique({
    where: {
      orderId_productId_type: {
        orderId: orderItem.orderId,
        productId,
        type: "PRODUCT",
      },
    },
    select: { id: true },
  });
  if (existing) return { error: t.errors.reviewExists };

  await prisma.review.create({
    data: {
      orderId: orderItem.orderId,
      buyerId: ctx.userId,
      productId,
      type: "PRODUCT",
      rating,
      title,
      body,
      status: "PUBLISHED",
    },
  });

  revalidatePath(`/products/${slug}`);
  return { ok: true };
}
