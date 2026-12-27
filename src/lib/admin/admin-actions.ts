"use server";

import { revalidatePath } from "next/cache";
import type {
  CarrierStatus,
  MerchantStatus,
  ReviewStatus,
  UserRole,
  UserStatus,
} from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";
import { requireAdminPermission } from "@/lib/auth/authorize";
import {
  canAssignRole,
  type AdminRole,
  type AssignableRole,
} from "@/lib/auth/permissions";
import { writeAuditLog } from "@/lib/auth/audit";
import { slugify } from "@/lib/slug";
import { parseDecimalToMinorUnits } from "@/lib/domain/money";
import { evaluateCodSettlement } from "@/lib/domain/cod-reconciliation";
import { releaseInventory } from "@/lib/commerce/inventory-db";

interface AdminActionState {
  ok?: boolean;
  error?: string;
}

const USER_ROLES: readonly string[] = [
  "BUYER",
  "SELLER",
  "SELLER_STAFF",
  "CARRIER_OPERATOR",
  "SUPPORT_AGENT",
  "ADMIN",
  "SUPER_ADMIN",
];
const USER_STATUSES: readonly string[] = ["ACTIVE", "SUSPENDED", "DEACTIVATED"];
const MERCHANT_STATUSES: readonly string[] = [
  "PENDING_REVIEW",
  "ACTIVE",
  "SUSPENDED",
  "REJECTED",
];
const REVIEW_STATUSES: readonly string[] = ["PENDING", "PUBLISHED", "REJECTED", "HIDDEN"];

// --- Users (admin.users.manage = SUPER_ADMIN only) ---

export async function updateUserRoleAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const ctx = await requireAdminPermission("admin.users.manage");
  if (!ctx) return { error: "Not authorized." };

  const userId = String(formData.get("userId") ?? "");
  const role = String(formData.get("role") ?? "").trim().toUpperCase();
  if (!USER_ROLES.includes(role)) return { error: "Invalid role." };
  if (!canAssignRole(ctx.role as AdminRole, role as AssignableRole)) {
    return { error: "You cannot assign this role." };
  }
  if (userId === ctx.userId) return { error: "You cannot change your own role." };

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true },
  });
  if (!target) return { error: "User not found." };

  await prisma.user.update({ where: { id: userId }, data: { role: role as UserRole } });
  await writeAuditLog({
    actorId: ctx.userId,
    action: "USER_ROLE_CHANGED",
    entityType: "User",
    entityId: userId,
    metadata: { role },
  });
  revalidatePath("/admin/users");
  return { ok: true };
}

export async function updateUserStatusAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const ctx = await requireAdminPermission("admin.users.manage");
  if (!ctx) return { error: "Not authorized." };

  const userId = String(formData.get("userId") ?? "");
  const status = String(formData.get("status") ?? "").trim().toUpperCase();
  if (!USER_STATUSES.includes(status)) return { error: "Invalid status." };
  if (userId === ctx.userId) return { error: "You cannot change your own status." };

  await prisma.user.update({
    where: { id: userId },
    data: { status: status as UserStatus },
  });
  await writeAuditLog({
    actorId: ctx.userId,
    action: "USER_STATUS_CHANGED",
    entityType: "User",
    entityId: userId,
    metadata: { status },
  });
  revalidatePath("/admin/users");
  return { ok: true };
}

export async function deleteUserAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const ctx = await requireAdminPermission("admin.users.manage");
  if (!ctx) return { error: "Not authorized." };

  const userId = String(formData.get("userId") ?? "");
  if (userId === ctx.userId) return { error: "You cannot delete your own account." };

  try {
    await prisma.user.delete({ where: { id: userId } });
  } catch {
    return { error: "Could not delete (the account may have orders or history)." };
  }
  await writeAuditLog({
    actorId: ctx.userId,
    action: "USER_DELETED",
    entityType: "User",
    entityId: userId,
  });
  revalidatePath("/admin/users");
  return { ok: true };
}

// --- Merchants ---

export async function updateMerchantStatusAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const ctx = await requireAdminPermission("admin.users.manage");
  if (!ctx) return { error: "Not authorized." };

  const merchantId = String(formData.get("merchantId") ?? "");
  const status = String(formData.get("status") ?? "").trim().toUpperCase();
  if (!MERCHANT_STATUSES.includes(status)) return { error: "Invalid status." };

  await prisma.merchant.update({
    where: { id: merchantId },
    data: {
      status: status as MerchantStatus,
      verifiedAt: status === "ACTIVE" ? new Date() : null,
    },
  });
  await writeAuditLog({
    actorId: ctx.userId,
    action: "MERCHANT_STATUS_CHANGED",
    entityType: "Merchant",
    entityId: merchantId,
    metadata: { status },
  });
  revalidatePath("/admin/users");
  return { ok: true };
}

// --- Categories ---

export async function createCategoryAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const ctx = await requireAdminPermission("admin.categories.manage");
  if (!ctx) return { error: "Not authorized." };

  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Name is required." };
  const slug = slugify(name);
  if (!slug) return { error: "Could not generate a slug for this name." };

  const existing = await prisma.category.findUnique({ where: { slug } });
  if (existing) return { error: "A category with this name already exists." };

  await prisma.category.create({ data: { name, slug, isActive: true } });
  await writeAuditLog({
    actorId: ctx.userId,
    action: "CATEGORY_CREATED",
    entityType: "Category",
    entityId: slug,
    metadata: { name },
  });
  revalidatePath("/admin/catalog");
  return { ok: true };
}

export async function updateCategoryAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const ctx = await requireAdminPermission("admin.categories.manage");
  if (!ctx) return { error: "Not authorized." };

  const categoryId = String(formData.get("categoryId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const isActive = String(formData.get("isActive") ?? "false") === "true";
  if (!name) return { error: "Name is required." };

  await prisma.category.update({
    where: { id: categoryId },
    data: { name, isActive },
  });
  await writeAuditLog({
    actorId: ctx.userId,
    action: "CATEGORY_UPDATED",
    entityType: "Category",
    entityId: categoryId,
    metadata: { name, isActive },
  });
  revalidatePath("/admin/catalog");
  return { ok: true };
}

export async function deleteCategoryAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const ctx = await requireAdminPermission("admin.categories.manage");
  if (!ctx) return { error: "Not authorized." };

  const categoryId = String(formData.get("categoryId") ?? "");
  try {
    await prisma.category.delete({ where: { id: categoryId } });
  } catch {
    return { error: "Could not delete this category." };
  }
  await writeAuditLog({
    actorId: ctx.userId,
    action: "CATEGORY_DELETED",
    entityType: "Category",
    entityId: categoryId,
  });
  revalidatePath("/admin/catalog");
  return { ok: true };
}

// --- Reviews (admin.catalog.moderate) ---

export async function moderateReviewAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const ctx = await requireAdminPermission("admin.catalog.moderate");
  if (!ctx) return { error: "Not authorized." };

  const reviewId = String(formData.get("reviewId") ?? "");
  const status = String(formData.get("status") ?? "").trim().toUpperCase();

  if (status === "DELETE") {
    await prisma.review.delete({ where: { id: reviewId } });
  } else if (REVIEW_STATUSES.includes(status)) {
    await prisma.review.update({
      where: { id: reviewId },
      data: { status: status as ReviewStatus },
    });
  } else {
    return { error: "Invalid action." };
  }

  await writeAuditLog({
    actorId: ctx.userId,
    action: "REVIEW_MODERATED",
    entityType: "Review",
    entityId: reviewId,
    metadata: { status },
  });
  revalidatePath("/admin/catalog");
  return { ok: true };
}

// --- Carriers (admin.carriers.manage) ---

const CARRIER_STATUSES: readonly string[] = [
  "DRAFT",
  "ACTIVE",
  "SUSPENDED",
  "RETIRED",
];

export async function createCarrierAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const ctx = await requireAdminPermission("admin.carriers.manage");
  if (!ctx) return { error: "Not authorized." };

  const code = String(formData.get("code") ?? "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "_");
  const name = String(formData.get("name") ?? "").trim();
  const codSupported = formData.get("codSupported") === "true";

  if (!code || !name) return { error: "Code and name are required." };
  if (!/^[A-Z0-9_-]{2,32}$/.test(code)) {
    return { error: "Code must be 2-32 chars: A-Z, 0-9, _ or -." };
  }

  const existing = await prisma.carrier.findUnique({ where: { code } });
  if (existing) return { error: "A carrier with this code already exists." };

  await prisma.carrier.create({
    data: {
      code,
      name,
      codSupported,
      status: "ACTIVE",
      regions: ["MA"],
      capabilities: {},
    },
  });

  await writeAuditLog({
    actorId: ctx.userId,
    action: "CARRIER_CREATED",
    entityType: "Carrier",
    entityId: code,
    metadata: { code, name, codSupported },
  });
  revalidatePath("/admin/logistics");
  return { ok: true };
}

export async function updateCarrierStatusAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const ctx = await requireAdminPermission("admin.carriers.manage");
  if (!ctx) return { error: "Not authorized." };

  const carrierId = String(formData.get("carrierId") ?? "");
  const status = String(formData.get("status") ?? "").trim().toUpperCase();

  if (!CARRIER_STATUSES.includes(status)) return { error: "Invalid status." };

  const carrier = await prisma.carrier.findUnique({
    where: { id: carrierId },
    select: { id: true },
  });
  if (!carrier) return { error: "Carrier not found." };

  await prisma.carrier.update({
    where: { id: carrierId },
    data: { status: status as CarrierStatus },
  });

  await writeAuditLog({
    actorId: ctx.userId,
    action: "CARRIER_STATUS_CHANGED",
    entityType: "Carrier",
    entityId: carrierId,
    metadata: { status },
  });
  revalidatePath("/admin/logistics");
  return { ok: true };
}

// --- Settlements (admin.settlements.reconcile) ---

export async function updateSettlementAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const ctx = await requireAdminPermission("admin.settlements.reconcile");
  if (!ctx) return { error: "Not authorized." };

  const settlementId = String(formData.get("settlementId") ?? "");
  const collectedRaw = String(formData.get("collected") ?? "").trim();
  const remittedRaw = String(formData.get("remitted") ?? "").trim();

  const settlement = await prisma.settlement.findUnique({
    where: { id: settlementId },
    select: {
      id: true,
      expectedAmountMinor: true,
      currency: true,
      collectedAmountMinor: true,
      remittedAmountMinor: true,
      orderId: true,
    },
  });
  if (!settlement) return { error: "Settlement not found." };

  let collectedMinor: number | null | undefined;
  if (collectedRaw) {
    try {
      const parsed = parseDecimalToMinorUnits(collectedRaw, settlement.currency);
      if (parsed < 0) return { error: "Invalid collected amount." };
      collectedMinor = parsed;
    } catch {
      return { error: "Invalid collected amount." };
    }
  }

  let remittedMinor: number | null | undefined;
  if (remittedRaw) {
    try {
      const parsed = parseDecimalToMinorUnits(remittedRaw, settlement.currency);
      if (parsed < 0) return { error: "Invalid remitted amount." };
      remittedMinor = parsed;
    } catch {
      return { error: "Invalid remitted amount." };
    }
  }

  const order = await prisma.order.findUnique({
    where: { id: settlement.orderId },
    select: { status: true },
  });
  const delivered = order?.status === "DELIVERED";

  const result = evaluateCodSettlement({
    expectedMinor: settlement.expectedAmountMinor,
    delivered,
    collectedReportedMinor:
      collectedMinor === undefined
        ? settlement.collectedAmountMinor
        : collectedMinor,
    remittedReceivedMinor:
      remittedMinor === undefined ? settlement.remittedAmountMinor : remittedMinor,
  });

  await prisma.settlement.update({
    where: { id: settlementId },
    data: {
      collectedAmountMinor:
        collectedMinor === undefined
          ? settlement.collectedAmountMinor
          : collectedMinor,
      remittedAmountMinor:
        remittedMinor === undefined ? settlement.remittedAmountMinor : remittedMinor,
      remittanceDate: remittedMinor != null ? new Date() : undefined,
      state: result.state,
      discrepancyMinor:
        result.remittanceDiscrepancyMinor ?? result.collectedVsExpectedMinor,
    },
  });

  await writeAuditLog({
    actorId: ctx.userId,
    action: "SETTLEMENT_UPDATED",
    entityType: "Settlement",
    entityId: settlementId,
    metadata: { state: result.state },
  });
  revalidatePath("/admin/settlements");
  return { ok: true };
}


// --- Orders (admin.orders.delete = SUPER_ADMIN only) ---

/**
 * Delete one order, with everything that belongs to it.
 *
 * The state machine has no DELETED state: a cancelled order still sits in the
 * seller's history and still counts in some reports, and a test or junk order
 * had no way out of the store at all. This is that way, and it is deliberately
 * narrow:
 *
 * - SUPER_ADMIN only. Checked here, on the server, for every call: the role is
 *   reloaded from the database, and the permission is reserved to SUPER_ADMIN
 *   in permissions.ts. Hiding the button is not the control.
 * - One order at a time, addressed by its id, and the caller has to type the
 *   order's own reference back. A stray click cannot delete a real sale.
 * - The order's rows go with it through the schema's cascades (items, events,
 *   COD and HeroDrop push rows, payment, settlement, shipment, dispute,
 *   reviews), plus its stock release and its "new order" notifications.
 * - The order group is removed once its last order is gone, so no empty group
 *   is left behind, and the checkout address goes when nothing else uses it.
 *
 * Nothing here touches a product, a customer account, a merchant or a setting.
 */
export async function deleteOrderAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const ctx = await requireAdminPermission("admin.orders.delete");
  // requireAdminPermission already fails closed; this is the second, explicit
  // check, so the role itself is named here and not only through a permission.
  if (!ctx || ctx.role !== "SUPER_ADMIN") return { error: "Not authorized." };

  const orderId = String(formData.get("orderId") ?? "").trim();
  const typed = String(formData.get("reference") ?? "").trim().toUpperCase();
  if (!orderId) return { error: "Choose the order to delete." };
  if (!typed) return { error: "Type the order reference to confirm." };

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, reference: true, groupId: true, shippingAddressId: true },
  });
  if (!order) return { error: "That order no longer exists." };
  if (typed !== order.reference.toUpperCase()) {
    return { error: `The reference does not match. Type ${order.reference} exactly.` };
  }

  try {
    await prisma.$transaction(async (tx) => {
      // Stock held by an order that is being removed goes back to the shelf,
      // or the product keeps selling one unit short forever. Idempotent: it
      // releases only what is still reserved.
      const items = await tx.orderItem.findMany({
        where: { orderId: order.id },
        select: { productId: true, quantity: true },
      });
      for (const item of items) {
        const inv = await tx.inventoryItem.findFirst({
          where: { productId: item.productId },
          select: { id: true },
        });
        if (inv) await releaseInventory(tx, inv.id, item.quantity, order.reference);
      }

      // The seller's "new order ORD-…" notices point at an order that is about
      // to stop existing; they go with it.
      await tx.notification.deleteMany({
        where: { idempotencyKey: { startsWith: `order-created:${order.id}:` } },
      });

      await tx.order.delete({ where: { id: order.id } });

      if (order.groupId) {
        const groupId = order.groupId;
        const remaining = await tx.order.count({ where: { groupId } });
        if (remaining === 0) {
          const group = await tx.orderGroup.findUnique({
            where: { id: groupId },
            select: { shippingAddressId: true },
          });
          await tx.orderGroup.delete({ where: { id: groupId } });

          const addressId = group?.shippingAddressId ?? order.shippingAddressId;
          if (addressId) {
            const [ordersUsing, groupsUsing] = await Promise.all([
              tx.order.count({
                where: {
                  OR: [
                    { shippingAddressId: addressId },
                    { billingAddressId: addressId },
                  ],
                },
              }),
              tx.orderGroup.count({ where: { shippingAddressId: addressId } }),
            ]);
            if (ordersUsing === 0 && groupsUsing === 0) {
              await tx.address.delete({ where: { id: addressId } });
            }
          }
        }
      }
    });
  } catch (err) {
    console.error(
      "[admin] order delete failed:",
      err instanceof Error ? err.message : err,
    );
    return { error: "Could not delete the order. Nothing was changed." };
  }

  await writeAuditLog({
    actorId: ctx.userId,
    action: "ORDER_DELETED",
    entityType: "Order",
    entityId: order.id,
    metadata: { reference: order.reference, groupId: order.groupId },
  });
  revalidatePath("/admin/orders");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/orders");
  revalidatePath("/dashboard/earnings");
  return { ok: true };
}
