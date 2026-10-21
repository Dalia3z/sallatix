/**
 * Order data-access layer with tenant isolation.
 *
 * Buyer queries filter by `buyerId`; seller queries filter by `merchantId`.
 * Seller views never include the buyer's account (email) — only the shipping
 * details needed for fulfillment.
 */
import { prisma } from "@/lib/db";
import { safeQuery } from "@/lib/admin/safe-query";

export function listBuyerOrders(buyerId: string) {
  return safeQuery(() =>
    prisma.order.findMany({
      where: { buyerId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        reference: true,
        status: true,
        paymentMethod: true,
        totalMinor: true,
        currency: true,
        createdAt: true,
        merchant: { select: { name: true } },
        items: { select: { id: true, nameSnapshot: true, quantity: true } },
      },
    }),
  );
}

export function getBuyerOrder(buyerId: string, orderId: string) {
  return safeQuery(() =>
    prisma.order.findFirst({
      where: { id: orderId, buyerId },
      include: {
        items: true,
        merchant: { select: { name: true } },
        shippingAddress: true,
        events: { orderBy: { createdAt: "asc" } },
      },
    }),
  );
}

export function listSellerOrders(merchantId: string) {
  return safeQuery(() =>
    prisma.order.findMany({
      where: { merchantId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        reference: true,
        status: true,
        paymentMethod: true,
        totalMinor: true,
        currency: true,
        createdAt: true,
        items: { select: { id: true, nameSnapshot: true, quantity: true } },
      },
    }),
  );
}

export function getSellerOrder(merchantId: string, orderId: string) {
  return safeQuery(() =>
    prisma.order.findFirst({
      where: { id: orderId, merchantId },
      include: {
        items: true,
        shippingAddress: true,
        events: { orderBy: { createdAt: "asc" } },
      },
    }),
  );
}
