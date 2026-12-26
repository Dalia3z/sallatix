import type { Prisma } from "@/generated/prisma/client";

type Tx = Prisma.TransactionClient;

/**
 * Record what a delivered cash-on-delivery order means for money: the buyer has
 * paid, and the courier owes the seller what they collected.
 *
 * Delivery is the moment COD money becomes real: the buyer hands cash to the
 * courier and the seller is owed that amount. Until this record exists there is
 * nothing for the seller's earnings view to report and nothing for admin
 * reconciliation (admin/settlements) to reconcile, which is why delivered COD
 * orders used to leave no trace of money anywhere.
 *
 * Idempotent: an order that already has a settlement keeps it, so
 * reconciliation data is never overwritten by a repeated transition.
 */
export async function recordCodSettlement(
  tx: Tx,
  orderId: string,
): Promise<void> {
  const order = await tx.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      totalMinor: true,
      currency: true,
      paymentMethod: true,
      paymentState: true,
      settlement: { select: { id: true } },
    },
  });
  if (!order) return;
  if (order.paymentMethod !== "CASH_ON_DELIVERY") return;

  // Delivery is when the cash changes hands: the payment stops being pending.
  // Idempotent, so a repeated transition cannot flip anything back.
  if (order.paymentState !== "PAID") {
    await tx.order.update({
      where: { id: order.id },
      data: { paymentState: "PAID" },
    });
    await tx.payment.updateMany({
      where: { orderId: order.id },
      data: { state: "PAID" },
    });
  }

  if (order.settlement) return;

  await tx.settlement.create({
    data: {
      orderId: order.id,
      expectedAmountMinor: order.totalMinor,
      currency: order.currency,
      state: "EXPECTED",
    },
  });
}
