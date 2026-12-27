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
        // The product is needed for one thing only: which supplier's SKU it
        // carries, because that decides which delivery panel the seller sees.
        items: { include: { product: { select: { codSku: true, herodropSku: true } } } },
        shippingAddress: true,
        events: { orderBy: { createdAt: "asc" } },
        codOrder: true,
        herodropOrder: true,
      },
    }),
  );
}

/** Aggregate seller dashboard stats (products, orders, pending, revenue). */
export function getSellerStats(merchantId: string) {
  return safeQuery(async () => {
    const [products, orders, pending, revenue] = await Promise.all([
      prisma.product.count({ where: { merchantId } }),
      prisma.order.count({ where: { merchantId } }),
      prisma.order.count({ where: { merchantId, status: "PENDING_CONFIRMATION" } }),
      prisma.order.aggregate({
        where: { merchantId, status: "DELIVERED" },
        _sum: { totalMinor: true },
      }),
    ]);
    return {
      products,
      orders,
      pending,
      revenueMinor: revenue._sum.totalMinor ?? 0,
    };
  });
}

/** Orders currently in the delivery flow (for the livreur dashboard). */
const DELIVERY_STATES = [
  "READY_FOR_PICKUP",
  "SHIPMENT_REQUESTED",
  "SHIPPED",
  "IN_TRANSIT",
  "DELIVERY_ATTEMPTED",
] as const;

export function listDeliveryOrders() {
  return safeQuery(() =>
    prisma.order.findMany({
      where: { status: { in: [...DELIVERY_STATES] } },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        reference: true,
        status: true,
        totalMinor: true,
        currency: true,
        createdAt: true,
        merchant: { select: { name: true } },
        items: { select: { id: true, nameSnapshot: true, quantity: true } },
        shippingAddress: {
          select: { recipientName: true, city: true, line1: true, phone: true },
        },
      },
    }),
  );
}

export function getDeliveryOrder(orderId: string) {
  return safeQuery(() =>
    prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
        merchant: { select: { name: true } },
        shippingAddress: true,
        events: { orderBy: { createdAt: "asc" } },
      },
    }),
  );
}
