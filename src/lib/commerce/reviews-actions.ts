"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getAuthContext } from "@/lib/auth/authorize";

interface ReviewState {
  ok?: boolean;
  error?: string;
}

/** Create a product review (verified purchase, 1–5 stars). */
export async function createReviewAction(
  _prev: ReviewState,
  formData: FormData,
): Promise<ReviewState> {
  const ctx = await getAuthContext();
  if (!ctx) return { error: "You must be signed in to write a review." };

  const productId = String(formData.get("productId") ?? "");
  const slug = String(formData.get("slug") ?? "");
  const rating = Number(String(formData.get("rating") ?? ""));
  const title = String(formData.get("title") ?? "").trim() || undefined;
  const body = String(formData.get("body") ?? "").trim();

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { error: "Please choose a rating from 1 to 5." };
  }
  if (!body) return { error: "Please write a short review." };

  // Verified purchase: the buyer must have an order containing this product.
  const orderItem = await prisma.orderItem.findFirst({
    where: { productId, order: { buyerId: ctx.userId } },
    select: { orderId: true },
  });
  if (!orderItem) {
    return { error: "You can only review products you have purchased." };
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
  if (existing) return { error: "You already reviewed this product." };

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
