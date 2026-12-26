import { cookies } from "next/headers";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { getAuthContext } from "@/lib/auth/authorize";
import {
  addQuantities,
  clampQuantity,
  generateGuestToken,
  hashGuestToken,
} from "./cart-domain";

export const CART_COOKIE_NAME = "sallatix_cart";
const CART_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export type CartError = { ok: true } | { ok: false; error: string };

type Tx = Prisma.TransactionClient;

// ---------------------------------------------------------------------------
// Guest token cookie helpers (HttpOnly, SameSite, Secure in production)
// ---------------------------------------------------------------------------

export async function readGuestToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(CART_COOKIE_NAME)?.value ?? null;
}

async function writeGuestToken(token: string): Promise<void> {
  const store = await cookies();
  store.set(CART_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: CART_COOKIE_MAX_AGE,
  });
}

async function clearGuestToken(): Promise<void> {
  const store = await cookies();
  store.delete(CART_COOKIE_NAME);
}

/** Return the current guest token (from the cookie) or create and set one. */
export async function getOrCreateGuestToken(): Promise<{
  token: string;
  anonymousId: string;
}> {
  const existing = await readGuestToken();
  if (existing) return { token: existing, anonymousId: hashGuestToken(existing) };
  const token = generateGuestToken();
  await writeGuestToken(token);
  return { token, anonymousId: hashGuestToken(token) };
}

// ---------------------------------------------------------------------------
// Cart resolution
// ---------------------------------------------------------------------------

export async function getOrCreateUserCart(userId: string) {
  return prisma.cart.upsert({
    where: { userId },
    create: { userId },
    update: {},
    select: { id: true },
  });
}

export async function getOrCreateGuestCart(anonymousId: string) {
  return prisma.cart.upsert({
    where: { anonymousId },
    create: { anonymousId },
    update: {},
    select: { id: true },
  });
}

// ---------------------------------------------------------------------------
// Server-side product/variant/inventory validation (never trust client input)
// ---------------------------------------------------------------------------

async function validateProductAndStock(
  tx: Tx,
  productId: string,
  variantId: string | null,
  quantity: number,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const product = await tx.product.findFirst({
    where: { id: productId, status: "PUBLISHED", moderationStatus: "APPROVED" },
    select: { id: true, merchant: { select: { status: true } } },
  });
  if (!product) return { ok: false, error: "Product is unavailable." };
  if (product.merchant.status !== "ACTIVE") {
    return { ok: false, error: "Product is unavailable." };
  }

  if (variantId) {
    const variant = await tx.productVariant.findFirst({
      where: { id: variantId, productId },
      select: { id: true },
    });
    if (!variant) return { ok: false, error: "Selected option is invalid." };
  }

  const inventory = await tx.inventoryItem.findFirst({
    where: { productId, variantId },
    select: { onHand: true, reserved: true },
  });
  const available = inventory ? inventory.onHand - inventory.reserved : 0;
  if (available < quantity) return { ok: false, error: "Not enough stock available." };

  return { ok: true };
}

// ---------------------------------------------------------------------------
// Cart mutations (each locks the cart row to serialize concurrent writers)
// ---------------------------------------------------------------------------

export async function addCartItem(
  cartId: string,
  productId: string,
  variantId: string | null,
  quantity: number,
): Promise<CartError> {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
    return { ok: false, error: "Quantity must be a whole number between 1 and 100." };
  }
  try {
    return await prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM carts WHERE id = ${cartId} FOR UPDATE
      `;
      if (locked.length === 0) return { ok: false, error: "Cart not found." };

      const valid = await validateProductAndStock(tx, productId, variantId, quantity);
      if (!valid.ok) return valid;

      const existing = await tx.cartItem.findFirst({
        where: { cartId, productId, variantId },
      });
      if (existing) {
        await tx.cartItem.update({
          where: { id: existing.id },
          data: { quantity: addQuantities(existing.quantity, quantity) },
        });
      } else {
        await tx.cartItem.create({
          data: { cartId, productId, variantId, quantity: clampQuantity(quantity) },
        });
      }
      return { ok: true };
    });
  } catch {
    return { ok: false, error: "Could not update the cart. Please try again." };
  }
}

export async function setCartItemQuantity(
  cartId: string,
  itemId: string,
  quantity: number,
): Promise<CartError> {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
    return { ok: false, error: "Quantity must be a whole number between 1 and 100." };
  }
  try {
    return await prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM carts WHERE id = ${cartId} FOR UPDATE
      `;
      if (locked.length === 0) return { ok: false, error: "Cart not found." };

      const item = await tx.cartItem.findFirst({
        where: { id: itemId, cartId },
        select: { id: true, productId: true, variantId: true },
      });
      if (!item) return { ok: false, error: "Item not found." };

      const valid = await validateProductAndStock(tx, item.productId, item.variantId, quantity);
      if (!valid.ok) return valid;

      await tx.cartItem.update({
        where: { id: item.id },
        data: { quantity: clampQuantity(quantity) },
      });
      return { ok: true };
    });
  } catch {
    return { ok: false, error: "Could not update the cart. Please try again." };
  }
}

export async function removeCartItem(cartId: string, itemId: string): Promise<CartError> {
  try {
    const deleted = await prisma.cartItem.deleteMany({ where: { id: itemId, cartId } });
    return deleted.count > 0 ? { ok: true } : { ok: false, error: "Item not found." };
  } catch {
    return { ok: false, error: "Could not update the cart. Please try again." };
  }
}

export async function clearCart(cartId: string): Promise<CartError> {
  try {
    await prisma.cartItem.deleteMany({ where: { cartId } });
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not clear the cart. Please try again." };
  }
}

// ---------------------------------------------------------------------------
// Guest → user merge
// ---------------------------------------------------------------------------

export async function mergeGuestCartIntoUser(
  userId: string,
  guestAnonymousId: string,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const guestCart = await tx.cart.findUnique({
      where: { anonymousId: guestAnonymousId },
      include: { items: true },
    });
    if (!guestCart) return;

    const userCart = await tx.cart.upsert({
      where: { userId },
      create: { userId },
      update: {},
      select: { id: true },
    });

    for (const item of guestCart.items) {
      const product = await tx.product.findFirst({
        where: { id: item.productId, status: "PUBLISHED", moderationStatus: "APPROVED" },
        select: { id: true, merchant: { select: { status: true } } },
      });
      if (!product || product.merchant.status !== "ACTIVE") continue;

      const existing = await tx.cartItem.findFirst({
        where: {
          cartId: userCart.id,
          productId: item.productId,
          variantId: item.variantId,
        },
      });
      if (existing) {
        await tx.cartItem.update({
          where: { id: existing.id },
          data: { quantity: addQuantities(existing.quantity, item.quantity) },
        });
      } else {
        await tx.cartItem.create({
          data: {
            cartId: userCart.id,
            productId: item.productId,
            variantId: item.variantId,
            quantity: clampQuantity(item.quantity),
          },
        });
      }
    }

    await tx.cart.delete({ where: { id: guestCart.id } });
  });
}

/** Called after login/register: merge the guest cart (cookie) into the user's cart. */
export async function mergeGuestCartOnLogin(userId: string): Promise<void> {
  const token = await readGuestToken();
  if (!token) return;
  try {
    await mergeGuestCartIntoUser(userId, hashGuestToken(token));
  } catch (err) {
    console.error("[cart] guest cart merge failed", err instanceof Error ? err.message : err);
  } finally {
    await clearGuestToken();
  }
}

/** Resolve the current cart id for READ (does not create a cart). */
export async function resolveCartIdReadOnly(): Promise<string | null> {
  const ctx = await getAuthContext();
  if (ctx) {
    const cart = await prisma.cart.findUnique({
      where: { userId: ctx.userId },
      select: { id: true },
    });
    return cart?.id ?? null;
  }
  const token = await readGuestToken();
  if (!token) return null;
  const cart = await prisma.cart.findUnique({
    where: { anonymousId: hashGuestToken(token) },
    select: { id: true },
  });
  return cart?.id ?? null;
}

/** Total quantity in the current cart (session or guest) — for the header badge. */
export async function getCartCount(): Promise<number> {
  const cartId = await resolveCartIdReadOnly();
  if (!cartId) return 0;
  const agg = await prisma.cartItem.aggregate({
    where: { cartId },
    _sum: { quantity: true },
  });
  return agg._sum.quantity ?? 0;
}

