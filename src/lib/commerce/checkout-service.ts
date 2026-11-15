import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";
import { reserveInventory } from "./inventory-db";

export class CheckoutError extends Error {}

export interface CheckoutShipping {
  recipientName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
}

export type CheckoutResult =
  | { ok: true; groupId: string }
  | { ok: false; error: string };

function generateOrderReference(): string {
  return `ORD-${randomBytes(4).toString("hex").toUpperCase()}`;
}

interface CheckoutLine {
  productId: string;
  variantId: string | null;
  quantity: number;
  name: string;
  sku: string | null;
  unitPrice: number;
  currency: string;
  lineTotal: number;
  inventoryItemId: string;
}

interface CheckoutGroup {
  merchantId: string;
  lines: CheckoutLine[];
  subtotal: number;
}

/**
 * Core multi-seller checkout (framework-agnostic, testable): the buyer's cart
 * becomes one `OrderGroup` + one child `Order` per seller, with item snapshots
 * and atomic inventory reservations in a single transaction.
 */
export async function createCheckout(
  userId: string,
  shipping: CheckoutShipping,
  idempotencyKey?: string,
): Promise<CheckoutResult> {
  if (idempotencyKey) {
    const existing = await prisma.orderGroup.findUnique({
      where: { idempotencyKey },
      select: { id: true },
    });
    if (existing) return { ok: true, groupId: existing.id };
  }

  const cart = await prisma.cart.findUnique({
    where: { userId },
    select: { id: true },
  });
  if (!cart) return { ok: false, error: "Your cart is empty." };

  let groupId: string;
  try {
    groupId = await prisma.$transaction(
      async (tx) => {
        const cartWithItems = await tx.cart.findUnique({
          where: { id: cart.id },
          include: {
            items: {
              include: {
                product: { include: { merchant: true } },
                variant: true,
              },
            },
          },
        });
        if (!cartWithItems || cartWithItems.items.length === 0) {
          throw new CheckoutError("Your cart is empty.");
        }

        const groups = new Map<string, CheckoutGroup>();

        for (const item of cartWithItems.items) {
          const product = item.product;
          if (
            product.status !== "PUBLISHED" ||
            product.moderationStatus !== "APPROVED" ||
            product.merchant.status !== "ACTIVE"
          ) {
            throw new CheckoutError(`"${product.name}" is no longer available.`);
          }

          if (item.variantId) {
            const variant = await tx.productVariant.findFirst({
              where: { id: item.variantId, productId: product.id },
              select: { id: true },
            });
            if (!variant) {
              throw new CheckoutError(
                `An option for "${product.name}" is no longer available.`,
              );
            }
          }

          const unitPrice = item.variant
            ? item.variant.priceMinor
            : product.salePriceMinor && product.salePriceMinor < product.priceMinor
              ? product.salePriceMinor
              : product.priceMinor;
          const lineTotal = unitPrice * item.quantity;

          const inventory = await tx.inventoryItem.findFirst({
            where: { productId: product.id, variantId: item.variantId ?? null },
            select: { id: true },
          });
          if (!inventory) {
            throw new CheckoutError(`"${product.name}" is out of stock.`);
          }

          let group = groups.get(product.merchantId);
          if (!group) {
            group = { merchantId: product.merchantId, lines: [], subtotal: 0 };
            groups.set(product.merchantId, group);
          }
          group.lines.push({
            productId: product.id,
            variantId: item.variantId ?? null,
            quantity: item.quantity,
            name: product.name,
            sku: product.sku,
            unitPrice,
            currency: product.currency,
            lineTotal,
            inventoryItemId: inventory.id,
          });
          group.subtotal += lineTotal;
        }

        const subtotalMinor = [...groups.values()].reduce(
          (sum, g) => sum + g.subtotal,
          0,
        );
        const totalMinor = subtotalMinor;

        const address = await tx.address.create({
          data: {
            userId,
            recipientName: shipping.recipientName,
            phone: shipping.phone,
            line1: shipping.line1,
            line2: shipping.line2,
            city: shipping.city,
            countryCode: "MA",
          },
        });

        const orderGroup = await tx.orderGroup.create({
          data: {
            buyerId: userId,
            currency: "MAD",
            idempotencyKey,
            shippingAddressId: address.id,
            subtotalMinor,
            deliveryTotalMinor: 0,
            totalMinor,
          },
        });

        for (const group of groups.values()) {
          const reference = generateOrderReference();
          const child = await tx.order.create({
            data: {
              reference,
              buyerId: userId,
              merchantId: group.merchantId,
              status: "PENDING_CONFIRMATION",
              paymentState: "PENDING",
              paymentMethod: "CASH_ON_DELIVERY",
              currency: "MAD",
              subtotalMinor: group.subtotal,
              discountMinor: 0,
              deliveryFeeMinor: 0,
              totalMinor: group.subtotal,
              shippingAddressId: address.id,
              groupId: orderGroup.id,
            },
          });

          for (const line of group.lines) {
            const reserved = await reserveInventory(
              tx,
              line.inventoryItemId,
              line.quantity,
              reference,
            );
            if (!reserved) {
              throw new CheckoutError(
                `Not enough stock for "${line.name}". Please adjust your cart.`,
              );
            }
            await tx.orderItem.create({
              data: {
                orderId: child.id,
                productId: line.productId,
                variantId: line.variantId,
                nameSnapshot: line.name,
                skuSnapshot: line.sku,
                unitPriceMinor: line.unitPrice,
                currency: line.currency,
                quantity: line.quantity,
                lineTotalMinor: line.lineTotal,
              },
            });
          }

          await tx.orderEvent.create({
            data: {
              orderId: child.id,
              type: "ORDER_CREATED",
              previousState: null,
              newState: "PENDING_CONFIRMATION",
              source: "BUYER",
              actorId: userId,
              metadata: { reference, groupId: orderGroup.id },
            },
          });
        }

        await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

        return orderGroup.id;
      },
      { maxWait: 20000, timeout: 120000 },
    );
  } catch (err) {
    if (err instanceof CheckoutError) return { ok: false, error: err.message };
    console.error("[checkout] create failed:", err instanceof Error ? err.message : err);
    return { ok: false, error: "Could not place the order. Please try again." };
  }

  return { ok: true, groupId };
}
