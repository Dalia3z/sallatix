"use server";

import { prisma } from "@/lib/db";

/**
 * The purchase event sent to Google Analytics for an order.
 *
 * One order, one event: the buyer's confirmation page asks for it, and the
 * database decides which request is allowed to send it. The claim is a single
 * conditional UPDATE, so two tabs opening the same confirmation at the same
 * moment cannot both win, a reload cannot send it again, and neither can the
 * link in the confirmation e-mail when the buyer opens it next week.
 *
 * It is claimed before it is sent rather than after: a duplicate would inflate
 * the revenue Aissa is about to make decisions with, while a send that fails
 * after the claim (the tag blocked in that one browser) loses a single event
 * that the order row still holds the source for.
 */

export interface PurchaseEventItem {
  item_id: string;
  item_name: string;
  price: number;
  quantity: number;
}

export interface PurchaseEventPayload {
  transaction_id: string;
  value: number;
  currency: string;
  items: PurchaseEventItem[];
}

/**
 * Claim this order's purchase event. Returns the payload for the one caller that
 * won the claim, and null for every caller after it - including an order that
 * does not exist, so a made-up reference can never produce an event.
 */
export async function claimPurchaseEvent(
  reference: string,
): Promise<PurchaseEventPayload | null> {
  const trimmed = (reference ?? "").trim();
  if (!trimmed) return null;

  const claimed = await prisma.order.updateMany({
    where: { reference: trimmed, purchaseEventSentAt: null },
    data: { purchaseEventSentAt: new Date() },
  });
  if (claimed.count === 0) return null;

  const order = await prisma.order.findUnique({
    where: { reference: trimmed },
    select: {
      reference: true,
      totalMinor: true,
      currency: true,
      items: {
        select: {
          productId: true,
          nameSnapshot: true,
          unitPriceMinor: true,
          quantity: true,
        },
      },
    },
  });
  if (!order) return null;

  return {
    transaction_id: order.reference,
    // Minor units are integers; Analytics wants the major unit.
    value: order.totalMinor / 100,
    currency: order.currency,
    items: order.items.map((item) => ({
      item_id: item.productId,
      item_name: item.nameSnapshot,
      price: item.unitPriceMinor / 100,
      quantity: item.quantity,
    })),
  };
}
