"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getAuthContext } from "@/lib/auth/authorize";
import { isAdminRole } from "@/lib/auth/permissions";
import { getT } from "@/lib/i18n";
import { requestLocale } from "@/lib/i18n/request";
import {
  addCartItem,
  clearCart,
  getOrCreateGuestCart,
  getOrCreateGuestToken,
  getOrCreateUserCart,
  removeCartItem,
  setCartItemQuantity,
} from "./cart-service";

export interface CartActionState {
  ok?: boolean;
  error?: string;
}

const addSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().min(1).optional().nullable(),
  quantity: z.coerce.number().int().min(1).max(100),
});

const updateSchema = z.object({
  itemId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(100),
});

const removeSchema = z.object({
  itemId: z.string().min(1),
});

/**
 * Resolve the caller's cart id from the verified session (authenticated) or
 * the anonymous cookie (guest). Never accepts a cart/user id from the client.
 */
async function resolveCartId(): Promise<
  { ok: true; cartId: string } | { ok: false; error: string }
> {
  const t = getT(await requestLocale());
  const ctx = await getAuthContext();
  if (ctx) {
    if (isAdminRole(ctx.role)) {
      return { ok: false, error: t.errors.staffCart };
    }
    const cart = await getOrCreateUserCart(ctx.userId);
    return { ok: true, cartId: cart.id };
  }
  const { anonymousId } = await getOrCreateGuestToken();
  const cart = await getOrCreateGuestCart(anonymousId);
  return { ok: true, cartId: cart.id };
}

export async function addToCartAction(
  _prev: CartActionState,
  formData: FormData,
): Promise<CartActionState> {
  const locale = await requestLocale();
  const t = getT(locale);
  const parsed = addSchema.safeParse({
    productId: formData.get("productId"),
    variantId: formData.get("variantId") || undefined,
    quantity: formData.get("quantity") ?? "1",
  });
  if (!parsed.success) return { error: t.errors.invalidInput };

  const resolved = await resolveCartId();
  if (!resolved.ok) return { error: resolved.error };

  const result = await addCartItem(
    resolved.cartId,
    parsed.data.productId,
    parsed.data.variantId ?? null,
    parsed.data.quantity,
  );
  if (!result.ok) return { error: result.error };

  revalidatePath("/cart");
  revalidatePath("/", "layout");

  // A visitor whose JavaScript has not arrived yet submits this form the plain
  // way: the browser posts the whole form and waits for a whole page back, with
  // no pending state on screen to look at. Send that submit to the cart instead,
  // so the wait ends somewhere useful and the browser's own progress indicator
  // covers it. A hydrated submit carries Next-Action and keeps its in-place
  // "Ajouté", which is why the check is the header and not the form data.
  if (!(await headers()).has("next-action")) {
    redirect(locale === "ar" ? "/ar/cart" : "/cart");
  }

  return { ok: true };
}

export async function updateCartItemAction(
  _prev: CartActionState,
  formData: FormData,
): Promise<CartActionState> {
  const t = getT(await requestLocale());
  const parsed = updateSchema.safeParse({
    itemId: formData.get("itemId"),
    quantity: formData.get("quantity"),
  });
  if (!parsed.success) return { error: t.errors.invalidInput };

  const resolved = await resolveCartId();
  if (!resolved.ok) return { error: resolved.error };

  const result = await setCartItemQuantity(
    resolved.cartId,
    parsed.data.itemId,
    parsed.data.quantity,
  );
  if (!result.ok) return { error: result.error };

  revalidatePath("/cart");
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function removeCartItemAction(
  _prev: CartActionState,
  formData: FormData,
): Promise<CartActionState> {
  const t = getT(await requestLocale());
  const parsed = removeSchema.safeParse({ itemId: formData.get("itemId") });
  if (!parsed.success) return { error: t.errors.invalidInput };

  const resolved = await resolveCartId();
  if (!resolved.ok) return { error: resolved.error };

  const result = await removeCartItem(resolved.cartId, parsed.data.itemId);
  if (!result.ok) return { error: result.error };

  revalidatePath("/cart");
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function clearCartAction(): Promise<CartActionState> {
  const resolved = await resolveCartId();
  if (!resolved.ok) return { error: resolved.error };

  const result = await clearCart(resolved.cartId);
  if (!result.ok) return { error: result.error };

  revalidatePath("/cart");
  revalidatePath("/", "layout");
  return { ok: true };
}
