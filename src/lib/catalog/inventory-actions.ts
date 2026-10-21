/**
 * Seller inventory Server Action (set stock).
 *
 * Setting stock is a separate domain operation from product creation. The
 * merchant id is taken from the session, never from the client. Stock is set as
 * an absolute on-hand quantity and recorded in the inventory ledger.
 */
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getAuthContext } from "@/lib/auth/authorize";
import { getSellerMerchant } from "@/lib/auth/seller";

export interface StockFormState {
  error?: string;
}

export async function setStockAction(
  _prev: StockFormState,
  formData: FormData,
): Promise<StockFormState> {
  const ctx = await getAuthContext();
  if (!ctx) return { error: "You must be signed in." };

  const merchant = await getSellerMerchant(ctx.userId);
  if (!merchant) return { error: "Not authorized." };

  const productId = String(formData.get("productId") ?? "");
  const quantity = Number(String(formData.get("quantity") ?? ""));

  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 100000) {
    return { error: "Stock must be a whole number between 0 and 100000." };
  }

  const product = await prisma.product.findFirst({
    where: { id: productId, merchantId: merchant.id },
    select: { id: true, sku: true },
  });
  if (!product) return { error: "Product not found." };

  const existing = await prisma.inventoryItem.findFirst({
    where: { productId },
  });

  if (!existing) {
    const item = await prisma.inventoryItem.create({
      data: { productId, sku: product.sku, onHand: quantity, reserved: 0 },
    });
    await prisma.inventoryMovement.create({
      data: {
        inventoryItemId: item.id,
        reason: "INITIAL_STOCK",
        deltaOnHand: quantity,
        deltaReserved: 0,
        actorId: ctx.userId,
      },
    });
  } else {
    const delta = quantity - existing.onHand;
    if (delta !== 0) {
      await prisma.inventoryItem.update({
        where: { id: existing.id },
        data: { onHand: quantity },
      });
      await prisma.inventoryMovement.create({
        data: {
          inventoryItemId: existing.id,
          reason: "MANUAL_ADJUSTMENT",
          deltaOnHand: delta,
          deltaReserved: 0,
          actorId: ctx.userId,
        },
      });
    }
  }

  revalidatePath("/dashboard/products");
  redirect("/dashboard/products");
}
