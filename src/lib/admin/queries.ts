/**
 * Admin data-access layer. Every function returns a `QueryResult` so the UI can
 * distinguish real data from an unavailable data source (never fabricate).
 */
import { prisma } from "@/lib/db";
import { safeQuery } from "./safe-query";

export interface DashboardMetrics {
  users: number;
  merchants: number;
  products: number;
  pendingModeration: number;
  orders: number;
  openOrders: number;
  shipments: number;
  openDisputes: number;
  openReturns: number;
  pendingSettlements: number;
  carriers: number;
  failedJobs: number;
  aiExecutions: number;
}

const OPEN_ORDER_STATES = [
  "PENDING_CONFIRMATION",
  "CONFIRMED",
  "AWAITING_SHIPMENT_PREPARATION",
  "READY_FOR_PICKUP",
  "SHIPMENT_REQUESTED",
  "SHIPPED",
  "IN_TRANSIT",
  "DELIVERY_ATTEMPTED",
] as const;

const PENDING_SETTLEMENT_STATES = [
  "EXPECTED",
  "COLLECTED_REPORTED",
  "REMITTANCE_EXPECTED",
  "REMITTED",
] as const;

export function getDashboardMetrics() {
  return safeQuery(async (): Promise<DashboardMetrics> => {
    const [
      users,
      merchants,
      products,
      pendingModeration,
      orders,
      openOrders,
      shipments,
      openDisputes,
      openReturns,
      pendingSettlements,
      carriers,
      failedJobs,
      aiExecutions,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.merchant.count(),
      prisma.product.count(),
      prisma.product.count({ where: { moderationStatus: "PENDING" } }),
      prisma.order.count(),
      prisma.order.count({ where: { status: { in: [...OPEN_ORDER_STATES] } } }),
      prisma.shipment.count(),
      prisma.dispute.count({ where: { state: { in: ["OPEN", "UNDER_INVESTIGATION"] } } }),
      prisma.return.count({ where: { state: { not: "CLOSED" } } }),
      prisma.settlement.count({ where: { state: { in: [...PENDING_SETTLEMENT_STATES] } } }),
      prisma.carrier.count(),
      prisma.backgroundJob.count({ where: { status: "FAILED" } }),
      prisma.aIAgentExecution.count(),
    ]);
    return {
      users,
      merchants,
      products,
      pendingModeration,
      orders,
      openOrders,
      shipments,
      openDisputes,
      openReturns,
      pendingSettlements,
      carriers,
      failedJobs,
      aiExecutions,
    };
  });
}

export function listUsers(limit = 50) {
  return safeQuery(() =>
    prisma.user.findMany({
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        createdAt: true,
      },
    }),
  );
}

export function listMerchants(limit = 50) {
  return safeQuery(() =>
    prisma.merchant.findMany({
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        verifiedAt: true,
        createdAt: true,
        owner: { select: { email: true, name: true } },
        verifications: {
          where: { type: "IDENTITY" },
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { documentUrl: true, notes: true, status: true },
        },
      },
    }),
  );
}

export function listProductsPendingModeration(limit = 50) {
  return safeQuery(() =>
    prisma.product.findMany({
      where: { moderationStatus: "PENDING" },
      take: limit,
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
        priceMinor: true,
        currency: true,
        status: true,
        moderationStatus: true,
        merchantId: true,
        createdAt: true,
      },
    }),
  );
}

export function listLiveProducts(limit = 50) {
  return safeQuery(() =>
    prisma.product.findMany({
      where: { status: "PUBLISHED", moderationStatus: "APPROVED" },
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        slug: true,
        priceMinor: true,
        currency: true,
        status: true,
        moderationStatus: true,
        createdAt: true,
      },
    }),
  );
}

export function listReviews(limit = 50) {
  return safeQuery(() =>
    prisma.review.findMany({
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        rating: true,
        title: true,
        body: true,
        status: true,
        type: true,
        createdAt: true,
        product: { select: { name: true } },
        buyer: { select: { name: true, email: true } },
      },
    }),
  );
}

export function listCategories() {
  return safeQuery(() =>
    prisma.category.findMany({
      orderBy: { position: "asc" },
      select: { id: true, name: true, slug: true, parentId: true, isActive: true },
    }),
  );
}

export function listRecentOrders(limit = 50) {
  return safeQuery(() =>
    prisma.order.findMany({
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        reference: true,
        status: true,
        paymentState: true,
        paymentMethod: true,
        totalMinor: true,
        currency: true,
        merchantId: true,
        buyerId: true,
        createdAt: true,
        // Where the buyer came from. Shown next to the order so the channel that
        // produced it is visible without opening Analytics.
        attributionSource: true,
        attributionMedium: true,
        attributionCampaign: true,
        attributionLandingPath: true,
        attributionFirstVisitAt: true,
      },
    }),
  );
}

export function listShipments(limit = 50) {
  return safeQuery(() =>
    prisma.shipment.findMany({
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        trackingNumber: true,
        state: true,
        carrierId: true,
        externalShipmentId: true,
        createdAt: true,
      },
    }),
  );
}

export function listCarriers() {
  return safeQuery(() =>
    prisma.carrier.findMany({
      orderBy: { createdAt: "asc" },
      select: { id: true, code: true, name: true, status: true, codSupported: true },
    }),
  );
}

export function listReturns(limit = 50) {
  return safeQuery(() =>
    prisma.return.findMany({
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        state: true,
        reason: true,
        carrierReportedReason: true,
        restocked: true,
        createdAt: true,
      },
    }),
  );
}

export function listDisputes(limit = 50) {
  return safeQuery(() =>
    prisma.dispute.findMany({
      take: limit,
      orderBy: { createdAt: "desc" },
      select: { id: true, reason: true, state: true, orderId: true, createdAt: true },
    }),
  );
}

export function listSettlements(limit = 50) {
  return safeQuery(() =>
    prisma.settlement.findMany({
      take: limit,
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        state: true,
        expectedAmountMinor: true,
        collectedAmountMinor: true,
        remittedAmountMinor: true,
        discrepancyMinor: true,
        currency: true,
        orderId: true,
      },
    }),
  );
}

export function listPayments(limit = 50) {
  return safeQuery(() =>
    prisma.payment.findMany({
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        provider: true,
        method: true,
        state: true,
        amountMinor: true,
        currency: true,
        createdAt: true,
      },
    }),
  );
}

export function listAIAgentExecutions(limit = 50) {
  return safeQuery(() =>
    prisma.aIAgentExecution.findMany({
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        agent: true,
        status: true,
        model: true,
        tokensIn: true,
        tokensOut: true,
        costMinor: true,
        currency: true,
        durationMs: true,
        createdAt: true,
      },
    }),
  );
}

export function listSupportTickets(limit = 50) {
  return safeQuery(() =>
    prisma.supportTicket.findMany({
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        subject: true,
        status: true,
        priority: true,
        category: true,
        createdAt: true,
      },
    }),
  );
}

export function listNotifications(limit = 50) {
  return safeQuery(() =>
    prisma.notification.findMany({
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        channel: true,
        type: true,
        status: true,
        title: true,
        createdAt: true,
        // The last delivery attempt, so a failed send shows why instead of
        // only that it failed.
        attempts: {
          take: 1,
          orderBy: { attemptedAt: "desc" },
          select: { success: true, error: true },
        },
      },
    }),
  );
}

export function listSystemSettings() {
  return safeQuery(() =>
    prisma.systemSetting.findMany({
      orderBy: { key: "asc" },
      select: { key: true, value: true, valueType: true, description: true, updatedAt: true },
    }),
  );
}

export function listAuditLogs(limit = 100) {
  // metadata is intentionally omitted from the list view (may contain sensitive
  // data). A detail view must apply additional authorization before showing it.
  return safeQuery(() =>
    prisma.auditLog.findMany({
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        action: true,
        entityType: true,
        entityId: true,
        actorId: true,
        ipAddress: true,
        createdAt: true,
      },
    }),
  );
}

export function listIntegrationHealth() {
  return safeQuery(() =>
    prisma.integrationHealthRecord.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        integration: true,
        status: true,
        lastCheckedAt: true,
        latencyMs: true,
        message: true,
        createdAt: true,
      },
    }),
  );
}

export function listBackgroundJobs(limit = 50) {
  return safeQuery(() =>
    prisma.backgroundJob.findMany({
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        type: true,
        status: true,
        attempts: true,
        maxAttempts: true,
        error: true,
        createdAt: true,
      },
    }),
  );
}

