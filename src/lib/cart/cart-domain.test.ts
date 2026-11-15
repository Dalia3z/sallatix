import { describe, expect, it } from "vitest";
import {
  addQuantities,
  clampQuantity,
  generateGuestToken,
  hashGuestToken,
  isPositiveQuantity,
  lineKey,
  lineKeyEqual,
  MAX_CART_QUANTITY,
} from "./cart-domain";

describe("cart-domain quantities", () => {
  it("accepts positive integers within range", () => {
    expect(isPositiveQuantity(1)).toBe(true);
    expect(isPositiveQuantity(MAX_CART_QUANTITY)).toBe(true);
    expect(isPositiveQuantity(0)).toBe(false);
    expect(isPositiveQuantity(-1)).toBe(false);
    expect(isPositiveQuantity(MAX_CART_QUANTITY + 1)).toBe(false);
    expect(isPositiveQuantity(1.5)).toBe(false);
    expect(isPositiveQuantity("3")).toBe(false);
    expect(isPositiveQuantity(NaN)).toBe(false);
    expect(isPositiveQuantity(null)).toBe(false);
  });

  it("clamps quantities into range", () => {
    expect(clampQuantity(0)).toBe(1);
    expect(clampQuantity(-5)).toBe(1);
    expect(clampQuantity(500)).toBe(MAX_CART_QUANTITY);
    expect(clampQuantity(3)).toBe(3);
    expect(clampQuantity(1.5)).toBe(1);
  });

  it("sums and clamps quantities", () => {
    expect(addQuantities(2, 3)).toBe(5);
    expect(addQuantities(90, 20)).toBe(MAX_CART_QUANTITY);
    expect(addQuantities(0, 2)).toBe(2);
    expect(addQuantities(1.5, 2)).toBe(2); // non-integers treated as 0
  });
});

describe("cart-domain guest token", () => {
  it("generates long, unique, URL-safe tokens", () => {
    const a = generateGuestToken();
    const b = generateGuestToken();
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThanOrEqual(40);
    expect(a).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("hashes deterministically and never returns the raw token", () => {
    const token = "super-secret-token";
    const hash = hashGuestToken(token);
    expect(hash).toBe(hashGuestToken(token));
    expect(hash).not.toBe(token);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("cart-domain line keys", () => {
  it("normalises undefined variant to null", () => {
    expect(lineKey("p1", undefined)).toEqual({ productId: "p1", variantId: null });
    expect(lineKey("p1", null)).toEqual({ productId: "p1", variantId: null });
  });

  it("compares keys by product and variant", () => {
    expect(lineKeyEqual(lineKey("p1", null), lineKey("p1", undefined))).toBe(true);
    expect(lineKeyEqual(lineKey("p1", null), lineKey("p1", "v1"))).toBe(false);
    expect(lineKeyEqual(lineKey("p1", "v1"), lineKey("p2", "v1"))).toBe(false);
  });
});
