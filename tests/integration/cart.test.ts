import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { hashGuestToken } from "@/lib/cart/cart-domain";
import { getCartWithItems } from "@/lib/cart/cart-queries";
import {
  addCartItem,
  clearCart,
  getOrCreateGuestCart,
  getOrCreateUserCart,
  mergeGuestCartIntoUser,
  removeCartItem,
  setCartItemQuantity,
} from "@/lib/cart/cart-service";

const suffix = Date.now();
let ownerId: string;
let otherUserId: string;
let merchantId: string;
let productId: string; // PUBLISHED, no variant, onHand 10
let variantId: string; // belongs to productId, onHand 5
let otherProductId: string; // PUBLISHED, onHand 4
let otherVariantId: string; // belongs to otherProductId

const guestHashes = new Set<string>();
function guestHash(tag: string): string {
  const h = hashGuestToken(`guest-${tag}-${suffix}`);
  guestHashes.add(h);
  return h;
}

beforeAll(async () => {
  const owner = await prisma.user.create({
    data: { email: `cart-${suffix}@test.local`, role: "BUYER" },
  });
  ownerId = owner.id;
  const other = await prisma.user.create({
    data: { email: `cart-other-${suffix}@test.local`, role: "BUYER" },
  });
  otherUserId = other.id;

  const merchant = await prisma.merchant.create({
    data: { ownerId, name: "Cart Store", slug: `cart-store-${suffix}`, status: "ACTIVE" },
  });
  merchantId = merchant.id;

  const product = await prisma.product.create({
    data: {
      merchantId,
      name: "Cart Product",
      slug: `cart-prod-${suffix}`,
      priceMinor: 1000,
      currency: "MAD",
      status: "PUBLISHED",
      moderationStatus: "APPROVED",
    },
  });
  productId = product.id;
  await prisma.inventoryItem.create({ data: { productId, onHand: 10, reserved: 0 } });

  const variant = await prisma.productVariant.create({
    data: {
      productId,
      name: "Size L",
      sku: `cart-sku-${suffix}`,
      priceMinor: 1200,
      currency: "MAD",
    },
  });
  variantId = variant.id;
  await prisma.inventoryItem.create({ data: { productId, variantId, onHand: 5, reserved: 0 } });

  const otherProduct = await prisma.product.create({
    data: {
      merchantId,
      name: "Other Product",
      slug: `cart-other-prod-${suffix}`,
      priceMinor: 800,
      currency: "MAD",
      status: "PUBLISHED",
      moderationStatus: "APPROVED",
    },
  });
  otherProductId = otherProduct.id;
  await prisma.inventoryItem.create({ data: { productId: otherProductId, onHand: 4, reserved: 0 } });

  const otherVariant = await prisma.productVariant.create({
    data: {
      productId: otherProductId,
      name: "XL",
      sku: `cart-other-sku-${suffix}`,
      priceMinor: 900,
      currency: "MAD",
    },
  });
  otherVariantId = otherVariant.id;
  await prisma.inventoryItem.create({
    data: { productId: otherProductId, variantId: otherVariantId, onHand: 2, reserved: 0 },
  });
});

afterAll(async () => {
  await prisma.cart.deleteMany({
    where: {
      OR: [
        { userId: { in: [ownerId, otherUserId] } },
        { anonymousId: { in: [...guestHashes] } },
      ],
    },
  });
});

describe("cart (integration)", () => {
  it("creates a guest cart from an anonymous id", async () => {
    const anon = guestHash("create");
    const cart = await getOrCreateGuestCart(anon);
    const found = await prisma.cart.findUnique({ where: { anonymousId: anon } });
    expect(found).not.toBeNull();
    expect(found!.id).toBe(cart.id);
    expect(found!.userId).toBeNull();
  });

  it("adds, updates, removes, and clears items", async () => {
    const cart = await getOrCreateGuestCart(guestHash("lifecycle"));

    expect(await addCartItem(cart.id, productId, null, 2)).toEqual({ ok: true });
    let items = await prisma.cartItem.findMany({ where: { cartId: cart.id } });
    expect(items).toHaveLength(1);
    expect(items[0]!.quantity).toBe(2);

    expect(await setCartItemQuantity(cart.id, items[0]!.id, 5)).toEqual({ ok: true });
    items = await prisma.cartItem.findMany({ where: { cartId: cart.id } });
    expect(items[0]!.quantity).toBe(5);

    expect(await removeCartItem(cart.id, items[0]!.id)).toEqual({ ok: true });
    expect(await prisma.cartItem.findMany({ where: { cartId: cart.id } })).toHaveLength(0);

    await addCartItem(cart.id, productId, null, 3);
    expect(await clearCart(cart.id)).toEqual({ ok: true });
    expect(await prisma.cartItem.findMany({ where: { cartId: cart.id } })).toHaveLength(0);
  });

  it("dedupes NULL-variant adds into a single line", async () => {
    const cart = await getOrCreateGuestCart(guestHash("null"));
    await addCartItem(cart.id, productId, null, 1);
    await addCartItem(cart.id, productId, null, 2);
    const items = await prisma.cartItem.findMany({ where: { cartId: cart.id } });
    expect(items).toHaveLength(1);
    expect(items[0]!.quantity).toBe(3);
    expect(items[0]!.variantId).toBeNull();
  });

  it("tracks a variant separately and rejects a foreign variant", async () => {
    const cart = await getOrCreateGuestCart(guestHash("variant"));
    expect(await addCartItem(cart.id, productId, variantId, 1)).toEqual({ ok: true });
    expect(await addCartItem(cart.id, productId, variantId, 1)).toEqual({ ok: true });

    const items = await prisma.cartItem.findMany({ where: { cartId: cart.id } });
    expect(items).toHaveLength(1);
    expect(items[0]!.variantId).toBe(variantId);
    expect(items[0]!.quantity).toBe(2);

    const foreign = await addCartItem(cart.id, productId, otherVariantId, 1);
    expect(foreign.ok).toBe(false);
  });

  it("serializes concurrent adds into a single item", async () => {
    const cart = await getOrCreateGuestCart(guestHash("race"));
    await Promise.all(
      Array.from({ length: 6 }, () => addCartItem(cart.id, productId, null, 1)),
    );
    const items = await prisma.cartItem.findMany({ where: { cartId: cart.id } });
    expect(items).toHaveLength(1);
    expect(items[0]!.quantity).toBe(6);
  });

  it("rejects invalid quantities", async () => {
    const cart = await getOrCreateGuestCart(guestHash("qty"));
    expect((await addCartItem(cart.id, productId, null, 0)).ok).toBe(false);
    expect((await addCartItem(cart.id, productId, null, 101)).ok).toBe(false);
    expect((await addCartItem(cart.id, productId, null, 1.5)).ok).toBe(false);
    expect((await setCartItemQuantity(cart.id, "does-not-exist", 0)).ok).toBe(false);
  });

  it("rejects unknown products and insufficient stock", async () => {
    const cart = await getOrCreateGuestCart(guestHash("invalid"));
    const badProduct = await addCartItem(cart.id, "nonexistent-product-id", null, 1);
    expect(badProduct.ok).toBe(false);

    const tooMany = await addCartItem(cart.id, productId, null, 11); // onHand is 10
    expect(tooMany.ok).toBe(false);
  });

  it("isolates carts between users", async () => {
    const userCart = await getOrCreateUserCart(ownerId);
    const otherCart = await getOrCreateUserCart(otherUserId);

    await addCartItem(userCart.id, productId, null, 1);
    expect(await prisma.cartItem.findMany({ where: { cartId: otherCart.id } })).toHaveLength(0);

    const userItem = (await prisma.cartItem.findFirst({ where: { cartId: userCart.id } }))!;
    // A mutation using A's item id but B's cart id must not touch A's item.
    const cross = await setCartItemQuantity(otherCart.id, userItem.id, 5);
    expect(cross.ok).toBe(false);
    expect((await prisma.cartItem.findFirst({ where: { id: userItem.id } }))!.quantity).toBe(1);
  });

  it("merges a guest cart into a user cart, summing quantities", async () => {
    const guestHashId = guestHash("merge");
    const guestCart = await getOrCreateGuestCart(guestHashId);
    await addCartItem(guestCart.id, otherProductId, null, 2);

    const userCart = await getOrCreateUserCart(ownerId);
    await addCartItem(userCart.id, otherProductId, null, 1);

    await mergeGuestCartIntoUser(ownerId, guestHashId);

    const items = await prisma.cartItem.findMany({
      where: { cartId: userCart.id, productId: otherProductId },
    });
    expect(items).toHaveLength(1);
    expect(items[0]!.quantity).toBe(3);

    expect(await prisma.cart.findUnique({ where: { anonymousId: guestHashId } })).toBeNull();
  });

  it("repeated merge is a no-op after the guest cart is gone", async () => {
    const guestHashId = guestHash("merge-again");
    const guestCart = await getOrCreateGuestCart(guestHashId);
    await addCartItem(guestCart.id, otherProductId, null, 1);

    await mergeGuestCartIntoUser(ownerId, guestHashId);
    const userCart = await getOrCreateUserCart(ownerId);
    const before = await prisma.cartItem.findMany({
      where: { cartId: userCart.id, productId: otherProductId },
    });

    await mergeGuestCartIntoUser(ownerId, guestHashId);
    const after = await prisma.cartItem.findMany({
      where: { cartId: userCart.id, productId: otherProductId },
    });

    expect(after).toHaveLength(before.length);
    expect(after[0]!.quantity).toBe(before[0]!.quantity);
  });

  it("drops unavailable products during merge", async () => {
    const fading = await prisma.product.create({
      data: {
        merchantId,
        name: "Fading Product",
        slug: `cart-fade-${suffix}`,
        priceMinor: 500,
        currency: "MAD",
        status: "PUBLISHED",
        moderationStatus: "APPROVED",
      },
    });
    await prisma.inventoryItem.create({ data: { productId: fading.id, onHand: 5, reserved: 0 } });

    const guestHashId = guestHash("fade");
    const guestCart = await getOrCreateGuestCart(guestHashId);
    await addCartItem(guestCart.id, fading.id, null, 1);

    await prisma.product.update({ where: { id: fading.id }, data: { status: "ARCHIVED" } });

    const userCart = await getOrCreateUserCart(ownerId);
    await mergeGuestCartIntoUser(ownerId, guestHashId);

    const items = await prisma.cartItem.findMany({
      where: { cartId: userCart.id, productId: fading.id },
    });
    expect(items).toHaveLength(0);
  });

  it("re-reads the current product price (no cached price)", async () => {
    const cart = await getOrCreateGuestCart(guestHash("price"));
    await addCartItem(cart.id, productId, null, 1);

    await prisma.product.update({ where: { id: productId }, data: { priceMinor: 2500 } });
    const result = await getCartWithItems(cart.id);
    expect(result.ok).toBe(true);
    if (result.ok) {
      const item = result.data!.items.find((i) => i.productId === productId)!;
      expect(item.product.priceMinor).toBe(2500);
    }
    await prisma.product.update({ where: { id: productId }, data: { priceMinor: 1000 } });
  });
});

