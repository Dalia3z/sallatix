import { randomBytes } from "node:crypto";
import type { Attribution } from "@/lib/attribution";
import { resolveUnitPriceMinor } from "@/lib/catalog/price";
import { resolveOrderTotals } from "./delivery";
import { prisma } from "@/lib/db";
import { reserveInventory } from "./inventory-db";

export class CheckoutError extends Error {}

export interface CheckoutShipping {
  recipientName: string;
  phone: string;
  /** Where the order confirmation goes. Required: it is the only way to reach a guest. */
  email: string;
  line1: string;
  line2?: string;
  city: string;
}

export type CheckoutResult =
  | { ok: true; groupId: string }
  | { ok: false; error: string };

/**
 * The key a cart line is grouped under: one order per seller *and* per supplier,
 * because a COD Solutions product and a HeroDrop product are two shipments.
 * Pure and exported so the rule is testable without a database.
 */
export function orderGroupKey(merchantId: string, herodropSku: string | null): string {
  return `${merchantId}:${herodropSku ? "herodrop" : "cod"}`;
}

function generateOrderReference(): string {
  return `ORD-${randomBytes(4).toString("hex").toUpperCase()}`;
}

/**
 * The attribution columns an order records.
 *
 * A visit that left a first-touch record always has at least `direct`, so an
 * order from a normal visit never reads as unknown. A checkout with no record at
 * all - the cookie was cleared, or the visit predates the record - writes nulls:
 * saying `direct` there would be inventing a channel, and a report built on
 * invented rows is worse than one with a visible gap.
 */
export function orderAttributionColumns(
  attribution: Attribution | null | undefined,
  clientId: string | null | undefined,
) {
  const analyticsClientId = clientId?.trim() || null;
  if (!attribution) {
    return {
      attributionSource: null,
      attributionMedium: null,
      attributionCampaign: null,
      attributionReferrer: null,
      attributionLandingPath: null,
      attributionFirstVisitAt: null,
      attributionClientId: analyticsClientId,
    };
  }
  const firstVisitAt = new Date(attribution.firstVisitAt);
  return {
    attributionSource: attribution.source,
    attributionMedium: attribution.medium,
    attributionCampaign: attribution.campaign,
    attributionReferrer: attribution.referrer,
    attributionLandingPath: attribution.landingPath,
    attributionFirstVisitAt: Number.isNaN(firstVisitAt.getTime()) ? null : firstVisitAt,
    attributionClientId: analyticsClientId,
  };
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
  deliveryFeeMinor: number;
  totalMinor: number;
}

/**
 * Core multi-seller checkout (framework-agnostic, testable): the buyer's cart
 * becomes one `OrderGroup` + one child `Order` per seller, with item snapshots
 * and atomic inventory reservations in a single transaction.
 */
export async function createCheckout(input: {
  /** The account that placed the order, or null for a guest checkout. */
  buyerId: string | null;
  cartId: string;
  shipping: CheckoutShipping;
  idempotencyKey?: string;
  /** Where this buyer came from, read from the first-touch cookie at checkout. */
  attribution?: Attribution | null;
  /** The browser's Google Analytics client id, when it had one. */
  clientId?: string | null;
}): Promise<CheckoutResult> {
  const { buyerId, cartId, shipping, idempotencyKey } = input;
  // One row per seller shipment, so the same source is written on every order
  // the checkout produces: a cart split between two suppliers is still one visit.
  const attributionColumns = orderAttributionColumns(input.attribution, input.clientId);

  if (idempotencyKey) {
    const existing = await prisma.orderGroup.findUnique({
      where: { idempotencyKey },
      select: { id: true },
    });
    if (existing) return { ok: true, groupId: existing.id };
  }

  if (!shipping.email.trim()) {
    return { ok: false, error: "An email address is required so we can confirm your order." };
  }

  const cart = await prisma.cart.findUnique({
    where: { id: cartId },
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

          const unitPrice = resolveUnitPriceMinor(
            product,
            item.variant?.priceMinor ?? null,
          );
          const lineTotal = unitPrice * item.quantity;

          const inventory = await tx.inventoryItem.findFirst({
            where: { productId: product.id, variantId: item.variantId ?? null },
            select: { id: true },
          });
          if (!inventory) {
            throw new CheckoutError(`"${product.name}" is out of stock.`);
          }

          // One order per seller *and* per supplier. A cart can hold a COD
          // Solutions product and a HeroDrop product, and neither supplier can
          // deliver the other's item, so they are two shipments, two orders and
          // two confirmations. The buyer sees both on the confirmation page and
          // in the e-mail, each with the line that says who ships it.
          const groupKey = orderGroupKey(product.merchantId, product.herodropSku);
          let group = groups.get(groupKey);
          if (!group) {
            group = {
              merchantId: product.merchantId,
              lines: [],
              subtotal: 0,
              deliveryFeeMinor: 0,
              totalMinor: 0,
            };
            groups.set(groupKey, group);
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

        // One delivery charge per order (per seller shipment), from the single
        // delivery rule. The rule judges the goods subtotal of that order, so a
        // threshold is never met by adding the fee itself.
        for (const group of groups.values()) {
          const totals = resolveOrderTotals(group.subtotal);
          group.deliveryFeeMinor = totals.deliveryFeeMinor;
          group.totalMinor = totals.totalMinor;
        }

        const subtotalMinor = [...groups.values()].reduce(
          (sum, g) => sum + g.subtotal,
          0,
        );
        const deliveryTotalMinor = [...groups.values()].reduce(
          (sum, g) => sum + g.deliveryFeeMinor,
          0,
        );
        const totalMinor = subtotalMinor + deliveryTotalMinor;

        const address = await tx.address.create({
          data: {
            userId: buyerId,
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
            buyerId,
            currency: "MAD",
            idempotencyKey,
            shippingAddressId: address.id,
            subtotalMinor,
            deliveryTotalMinor,
            totalMinor,
          },
        });

        for (const group of groups.values()) {
          const reference = generateOrderReference();
          const child = await tx.order.create({
            data: {
              reference,
              buyerId,
              contactEmail: shipping.email.trim().toLowerCase(),
              merchantId: group.merchantId,
              status: "PENDING_CONFIRMATION",
              paymentState: "PENDING",
              paymentMethod: "CASH_ON_DELIVERY",
              currency: "MAD",
              subtotalMinor: group.subtotal,
              discountMinor: 0,
              deliveryFeeMinor: group.deliveryFeeMinor,
              totalMinor: group.totalMinor,
              shippingAddressId: address.id,
              groupId: orderGroup.id,
              ...attributionColumns,
            },
          });

          // A payment record from the start, so the order's payment state is
          // backed by a row instead of being a default nobody updates. COD is
          // PENDING until the cash is collected on delivery.
          await tx.payment.create({
            data: {
              orderId: child.id,
              method: "CASH_ON_DELIVERY",
              state: "PENDING",
              amountMinor: child.totalMinor,
              currency: child.currency,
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
              actorId: buyerId,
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
