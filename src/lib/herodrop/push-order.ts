/**
 * Push a confirmed store order to HeroDrop.
 *
 * The shape mirrors the COD Solutions push on purpose, because the seller sees
 * one panel per supplier on the same order page and two different behaviours
 * would be a trap. The rules that matter, all of them about what happens when
 * something goes wrong:
 *
 * - Nothing is sent until the seller confirms the order.
 * - HeroDrop dedupes on external_order_id, which is our order reference, so a
 *   retry after a timeout adopts the order that already exists there instead of
 *   creating a second one. The database makes a second row impossible as well
 *   (herodrop_orders.orderId is unique).
 * - A failure never touches the store order. The order stays CONFIRMED, the
 *   HerodropOrder row records FAILED with a readable reason, and the seller sees
 *   it on the order page.
 */

import { prisma } from "@/lib/db";
import { localMoroccanPhone } from "@/lib/cod/push-order";
import { canonicalCity, createOrder, HerodropApiError } from "./client";

export type HerodropPushResult =
  | { ok: true; orderNumber: string | null }
  | { ok: false; reason: string; state: "PENDING" | "FAILED" };

function money(minor: number): number {
  return Math.round(minor) / 100;
}

async function markFailed(orderId: string, reason: string) {
  await prisma.herodropOrder.upsert({
    where: { orderId },
    create: { orderId, state: "FAILED", lastError: reason },
    update: { state: "FAILED", lastError: reason },
  });
}

export async function pushOrderToHerodrop(orderId: string): Promise<HerodropPushResult> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: { include: { product: true } },
      shippingAddress: true,
      herodropOrder: true,
    },
  });
  if (!order) return { ok: false, reason: "Order not found.", state: "FAILED" };

  if (order.herodropOrder?.state === "PUSHED") {
    return { ok: true, orderNumber: order.herodropOrder.herodropOrderNumber ?? null };
  }

  const address = order.shippingAddress;
  const missing = order.items
    .filter((item) => !item.product?.herodropSku)
    .map((item) => item.nameSnapshot);
  if (missing.length > 0) {
    const reason = `No HeroDrop SKU for: ${missing.join(", ")}. Set it on the product before confirming again.`;
    await markFailed(orderId, reason);
    return { ok: false, reason, state: "FAILED" };
  }
  if (!address) {
    const reason = "The order has no shipping address, so it cannot be sent to HeroDrop.";
    await markFailed(orderId, reason);
    return { ok: false, reason, state: "FAILED" };
  }
  if (!address.city?.trim()) {
    const reason = "The shipping address has no city, and HeroDrop needs one.";
    await markFailed(orderId, reason);
    return { ok: false, reason, state: "FAILED" };
  }

  // Claim the row. A push that started less than a minute ago is still in
  // flight, and a second one would be a second order at HeroDrop.
  if (
    order.herodropOrder &&
    order.herodropOrder.state === "PENDING" &&
    order.herodropOrder.updatedAt.getTime() > Date.now() - 60_000
  ) {
    return { ok: false, reason: "A HeroDrop push for this order is already in progress.", state: "PENDING" };
  }
  await prisma.herodropOrder.upsert({
    where: { orderId },
    create: { orderId, state: "PENDING", attempts: 1 },
    update: { state: "PENDING", attempts: { increment: 1 } },
  });

  const city = await canonicalCity(address.city);
  // When the town is not in their table, their API keeps our text only as a
  // note and sends the parcel to its default city. Putting the buyer's own
  // words in the address as well is what the courier reads, so the parcel still
  // goes where the buyer lives.
  const street = [address.line1, address.line2, address.region].filter(Boolean).join(", ");
  if (!city.matched) {
    console.warn(`[herodrop] city "${address.city}" is not in their city table; sending the buyer's text`);
  }
  const customerAddress = city.matched
    ? street
    : [street, address.city.trim()].filter(Boolean).join(", ");

  try {
    const answer = await createOrder({
      customer_name: address.recipientName?.trim() || "Client Sallatix",
      customer_phone: localMoroccanPhone(address.phone ?? ""),
      city: city.sent,
      customer_address: customerAddress,
      total_amount: money(order.totalMinor),
      notes: `Sallatix ${order.reference}`,
      // Their dedupe key: the same reference can never become two orders.
      external_order_id: order.reference,
      items: order.items.map((item) => ({
        sku: item.product!.herodropSku!,
        product_name: item.nameSnapshot,
        quantity: item.quantity,
        price: money(item.quantity > 0 ? item.lineTotalMinor / item.quantity : item.lineTotalMinor),
      })),
    });

    if (answer.kind === "created" || answer.kind === "duplicate") {
      await prisma.herodropOrder.update({
        where: { orderId },
        data: {
          state: "PUSHED",
          herodropOrderNumber: answer.orderNumber,
          lastError: null,
        },
      });
      return { ok: true, orderNumber: answer.orderNumber };
    }

    // Rate limiting is not a failure of the order: it stays PENDING and the
    // seller's panel offers the same button, which is safe to press.
    if (answer.code === "rate_limited") {
      await prisma.herodropOrder.update({
        where: { orderId },
        data: { state: "PENDING", lastError: answer.message },
      });
      return { ok: false, reason: answer.message, state: "PENDING" };
    }

    await markFailed(orderId, answer.message);
    console.error(`[herodrop] push failed for ${order.reference}: ${answer.code}`);
    return { ok: false, reason: answer.message, state: "FAILED" };
  } catch (error) {
    const reason =
      error instanceof HerodropApiError
        ? error.message
        : "HeroDrop could not be reached. The order was not sent.";
    await markFailed(orderId, reason);
    console.error(`[herodrop] push failed for ${order.reference}: ${reason}`);
    return { ok: false, reason, state: "FAILED" };
  }
}
