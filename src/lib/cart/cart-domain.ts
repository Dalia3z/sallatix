import { createHash, randomBytes } from "node:crypto";

/** Maximum quantity allowed for a single cart line. */
export const MAX_CART_QUANTITY = 100;

/** A quantity is a positive integer within the allowed range. */
export function isPositiveQuantity(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= MAX_CART_QUANTITY
  );
}

/** Clamp a quantity into the allowed range. */
export function clampQuantity(value: number): number {
  if (!Number.isInteger(value)) return 1;
  return Math.min(MAX_CART_QUANTITY, Math.max(1, value));
}

/** Sum two quantities and clamp the result (the cart add/merge policy). */
export function addQuantities(a: number, b: number): number {
  const av = Number.isInteger(a) ? a : 0;
  const bv = Number.isInteger(b) ? b : 0;
  return clampQuantity(av + bv);
}

/** A cart line identity: product + optional variant. */
export interface CartLineKey {
  productId: string;
  variantId: string | null;
}

export function lineKey(
  productId: string,
  variantId: string | null | undefined,
): CartLineKey {
  return { productId, variantId: variantId ?? null };
}

export function lineKeyEqual(a: CartLineKey, b: CartLineKey): boolean {
  return a.productId === b.productId && a.variantId === b.variantId;
}

/** Generate a cryptographically secure anonymous cart token. */
export function generateGuestToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Hash a guest token for storage — the DB never stores the raw token. */
export function hashGuestToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
