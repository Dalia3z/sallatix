import { prisma } from "@/lib/db";
import { safeQuery } from "@/lib/admin/safe-query";

/**
 * Seller earnings and payouts.
 *
 * Money in this store moves as cash on delivery: the buyer pays the courier,
 * the courier owes the seller, and the seller is paid out when the amount is
 * remitted. Three numbers describe that, and a seller could see none of them
 * before this module existed:
 *
 *   earned    - order totals of delivered orders (the sale is complete)
 *   collected - what the courier reported collecting (admin reconciliation)
 *   remitted  - what has actually been paid out to the seller
 *
 * Everything is derived from orders and their Settlement record. No commission
 * is deducted: this is a single-seller store, the seller keeps the order total.
 */

/** States where the sale is complete and the money is owed to the seller. */
const EARNED_ORDER_STATES = ["DELIVERED", "CLOSED"] as const;

/** States where the order is still in the seller's hands. */
const IN_PROGRESS_ORDER_STATES = [
  "PENDING_CONFIRMATION",
  "CONFIRMED",
  "AWAITING_SHIPMENT_PREPARATION",
  "READY_FOR_PICKUP",
  "SHIPMENT_REQUESTED",
  "SHIPPED",
  "IN_TRANSIT",
  "DELIVERY_ATTEMPTED",
] as const;

export interface SellerEarningsRow {
  orderId: string;
  reference: string;
  status: string;
  totalMinor: number;
  createdAt: Date;
  settlement: {
    state: string;
    expectedAmountMinor: number;
    collectedAmountMinor: number | null;
    remittedAmountMinor: number | null;
  } | null;
}

export interface SellerEarnings {
  currency: string;
  earnedMinor: number;
  collectedMinor: number;
  remittedMinor: number;
  awaitingPayoutMinor: number;
  inProgressMinor: number;
  deliveredOrders: number;
  inProgressOrders: number;
  rows: SellerEarningsRow[];
}

export function getSellerEarnings(merchantId: string) {
  return safeQuery(async (): Promise<SellerEarnings> => {
    const [earned, inProgress] = await Promise.all([
      prisma.order.findMany({
        where: { merchantId, status: { in: [...EARNED_ORDER_STATES] } },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          reference: true,
          status: true,
          totalMinor: true,
          currency: true,
          createdAt: true,
          settlement: {
            select: {
              state: true,
              expectedAmountMinor: true,
              collectedAmountMinor: true,
              remittedAmountMinor: true,
            },
          },
        },
      }),
      prisma.order.aggregate({
        where: { merchantId, status: { in: [...IN_PROGRESS_ORDER_STATES] } },
        _sum: { totalMinor: true },
        _count: true,
      }),
    ]);

    const earnedMinor = earned.reduce((sum, order) => sum + order.totalMinor, 0);
    const collectedMinor = earned.reduce(
      (sum, order) => sum + (order.settlement?.collectedAmountMinor ?? 0),
      0,
    );
    const remittedMinor = earned.reduce(
      (sum, order) => sum + (order.settlement?.remittedAmountMinor ?? 0),
      0,
    );

    return {
      currency: earned[0]?.currency ?? "MAD",
      earnedMinor,
      collectedMinor,
      remittedMinor,
      awaitingPayoutMinor: earnedMinor - remittedMinor,
      inProgressMinor: inProgress._sum.totalMinor ?? 0,
      deliveredOrders: earned.length,
      inProgressOrders: inProgress._count,
      rows: earned.map((order) => ({
        orderId: order.id,
        reference: order.reference,
        status: order.status,
        totalMinor: order.totalMinor,
        createdAt: order.createdAt,
        settlement: order.settlement,
      })),
    };
  });
}
