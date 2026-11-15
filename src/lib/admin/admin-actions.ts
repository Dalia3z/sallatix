"use server";

import { revalidatePath } from "next/cache";
import type {
  MerchantStatus,
  ReviewStatus,
  UserRole,
  UserStatus,
} from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdminPermission } from "@/lib/auth/authorize";
import {
  canAssignRole,
  type AdminRole,
  type AssignableRole,
} from "@/lib/auth/permissions";
import { writeAuditLog } from "@/lib/auth/audit";
import { slugify } from "@/lib/slug";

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

