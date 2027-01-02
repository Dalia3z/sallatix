/**
 * Push a confirmed store order to COD Solutions.
 *
 * The rules that matter, all of them about what happens when something goes
 * wrong:
 *
 * - Nothing is sent until the seller confirms the order. A submitted order
 *   costs 2 MAD even if it is junk.
 * - COD has no idempotency key. The database makes a second row impossible
 *   (cod_orders.orderId is unique) and this module never re-posts blind: after a
 *   failure or a timeout it looks for the order at COD first.
 * - A failure never touches the store order. The order stays CONFIRMED, the
 *   CodOrder row records FAILED with a readable reason, and the seller sees it.
 */

import { prisma } from "@/lib/db";
import { canonicalCity } from "./cities";
import {
  CodApiError,
  createOrder,
  isProductsNotAccepted,
  listOrders,
  readOrderStatus,
  type CodOrder,
} from "./client";

export type PushResult =
  | { ok: true; codOrderId: string; codRef: string | null }
  | { ok: false; reason: string; state: "PENDING" | "FAILED" | "WAITING_ACCEPTANCE" };

/** "+212 6 22 66 27 96" and "0622662796" both become "0622662796". */
export function localMoroccanPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("212")) return "0" + digits.slice(3);
  if (digits.startsWith("00212")) return "0" + digits.slice(5);
  return digits;
}

function money(minor: number): number {
  return Math.round(minor) / 100;
}

/** Best-effort match for an order we may already have created. */
async function findExisting(phone: string, totalMinor: number): Promise<CodOrder | null> {
  const orders = await listOrders();
  const wanted = localMoroccanPhone(phone);
  const amount = money(totalMinor);
  const candidates = orders.filter((order) => {
    const orderPhone = order.recipient_phone ? localMoroccanPhone(String(order.recipient_phone)) : "";
    const orderAmount = Number(order.amount ?? NaN);
    return orderPhone === wanted && Number.isFinite(orderAmount) && Math.abs(orderAmount - amount) < 0.01;
  });
  if (candidates.length === 1) return candidates[0]!;
  if (candidates.length > 1) {
    // Ambiguous: more than one order at COD matches this buyer and amount. We do
    // not guess, because guessing either duplicates an order or adopts the wrong
    // one. The seller resolves it in the COD dashboard.
    console.warn(`[cod] ${candidates.length} possible existing orders for this buyer; not adopting any`);
  }
  return null;
}

async function markFailed(orderId: string, reason: string) {
  await prisma.codOrder.upsert({
    where: { orderId },
    create: { orderId, state: "FAILED", lastError: reason },
    update: { state: "FAILED", lastError: reason },
  });
}

/**
 * Queue the SKUs COD refused for not being accepted offers, so the request can
 * be filed in their dashboard without hunting the catalogue by hand.
 *
 * One row per SKU: the request is a catalogue action, and ten orders that hit the
 * same missing product are one thing to do, not ten.
 */
async function queueSkuRequests(
  order: { id: string; reference: string },
  items: Array<{ sku: string | null; name: string; productId: string | null }>,
) {
  for (const item of items) {
    if (!item.sku) continue;
    await prisma.codSkuRequest.upsert({
      where: { sku: item.sku },
      create: {
        sku: item.sku,
        productId: item.productId,
        productName: item.name,
        orderId: order.id,
        orderReference: order.reference,
      },
      update: {
        productName: item.name,
        orderId: order.id,
        orderReference: order.reference,
      },
    });
  }
}

export async function pushOrderToCod(orderId: string): Promise<PushResult> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: { include: { product: true } },
      shippingAddress: true,
      codOrder: true,
    },
  });
  if (!order) return { ok: false, reason: "Order not found.", state: "FAILED" };

  if (order.codOrder?.state === "PUSHED" && order.codOrder.codOrderId) {
    return { ok: true, codOrderId: order.codOrder.codOrderId, codRef: order.codOrder.codRef ?? null };
  }

  const address = order.shippingAddress;
  const missing = order.items.filter((item) => !item.product?.codSku).map((item) => item.nameSnapshot);
  if (missing.length > 0) {
    const reason = `No COD catalogue SKU for: ${missing.join(", ")}. Map the product before confirming again.`;
    await markFailed(orderId, reason);
    return { ok: false, reason, state: "FAILED" };
  }
  if (!address) {
    const reason = "The order has no shipping address, so it cannot be sent to COD.";
    await markFailed(orderId, reason);
    return { ok: false, reason, state: "FAILED" };
  }

  // Claim the row. A push that started less than a minute ago is still in
  // flight, and a second one would be a duplicate order at COD.
  if (
    order.codOrder &&
    order.codOrder.state === "PENDING" &&
    order.codOrder.updatedAt.getTime() > Date.now() - 60_000
  ) {
    return { ok: false, reason: "A COD push for this order is already in progress.", state: "PENDING" };
  }
  const claim = await prisma.codOrder.upsert({
    where: { orderId },
    create: { orderId, state: "PENDING", attempts: 1 },
    update: { state: "PENDING", attempts: { increment: 1 } },
  });
  const attemptCount = claim.attempts;

  const city = await canonicalCity(address.city);
  if (!city.matched) {
    console.warn(`[cod] city "${address.city}" not found in the COD table; sending the buyer's text`);
  }

  // A previous attempt may have created the order before failing. Look before
  // posting again: their API has no idempotency key.
  if (attemptCount > 1) {
    try {
      const existing = await findExisting(address.phone ?? "", order.totalMinor);
      if (existing) {
        await prisma.codOrder.update({
          where: { orderId },
          data: {
            state: "PUSHED",
            codOrderId: String(existing.id),
            codRef: existing.ref ?? null,
            lastError: null,
          },
        });
        return { ok: true, codOrderId: String(existing.id), codRef: existing.ref ?? null };
      }
    } catch (error) {
      if (error instanceof CodApiError && error.code === "rate_limited") {
        await prisma.codOrder.update({ where: { orderId }, data: { state: "PENDING", lastError: error.message } });
        return { ok: false, reason: error.message, state: "PENDING" };
      }
      const reason = "Could not read the COD order list to check for an existing order; not retrying blind.";
      await markFailed(orderId, reason);
      return { ok: false, reason, state: "FAILED" };
    }
  }

  try {
    const created = await createOrder({
      recipient_name: address.recipientName?.trim() || "Client Sallatix",
      recipient_phone: localMoroccanPhone(address.phone ?? ""),
      recipient_address: [address.line1, address.line2, address.region].filter(Boolean).join(", "),
      city_name: city.sent,
      seller_note: `Sallatix ${order.reference}`,
      items: order.items.map((item) => ({
        product_sku: item.product.codSku!,
        quantity: item.quantity,
        total_price: money(item.lineTotalMinor),
      })),
    });
    await prisma.codOrder.update({
      where: { orderId },
      data: {
        state: "PUSHED",
        codOrderId: String(created.id),
        codRef: created.ref ?? null,
        lastError: null,
        // The status COD reports at creation is the first real one the seller
        // sees, so it is read with the same care as the poll's.
        lastStatus: readOrderStatus(created),
        history: created.history ?? [],
      },
    });
    return { ok: true, codOrderId: String(created.id), codRef: created.ref ?? null };
  } catch (error) {
    if (isProductsNotAccepted(error)) {
      // The product is in COD's catalogue but not an accepted offer on this
      // seller account, so their order endpoint refuses it. The order waits for
      // the acceptance instead of failing: it is the product that has to move,
      // not the order. The SKUs are queued so the request can be filed at once.
      const missing = order.items.map((item) => ({
        sku: item.product?.codSku ?? item.skuSnapshot,
        name: item.nameSnapshot,
        productId: item.product?.id ?? null,
      }));
      const listed = missing.map((item) => `${item.name} (${item.sku})`).join(", ");
      const reason = `Waiting for COD to accept ${listed} on the seller account. COD refuses an order for a product that is not an accepted offer yet; the request is queued and this order goes through once it is accepted.`;
      await prisma.codOrder.upsert({
        where: { orderId },
        create: { orderId, state: "WAITING_ACCEPTANCE", lastError: reason },
        update: { state: "WAITING_ACCEPTANCE", lastError: reason },
      });
      try {
        await queueSkuRequests({ id: order.id, reference: order.reference }, missing);
      } catch (queueError) {
        console.error(
          `[cod] could not queue the SKU request for ${order.reference}:`,
          queueError instanceof Error ? queueError.message : queueError,
        );
      }
      return { ok: false, reason, state: "WAITING_ACCEPTANCE" };
    }
    const reason =
      error instanceof CodApiError
        ? error.code === "missing_key"
          ? "COD is not configured on this environment (COD_API_KEY is missing)."
          : error.message
        : "COD Solutions could not be reached.";
    // Their debug mode returns stack traces; only our own summary is stored.
    await markFailed(orderId, reason);
    console.error(`[cod] push failed for ${order.reference}: ${reason}`);
    return { ok: false, reason, state: "FAILED" };
  }
}
