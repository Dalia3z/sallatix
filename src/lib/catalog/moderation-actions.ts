/**
 * Product moderation Server Actions (admin-only).
 *
 * Thin wrappers over the testable moderation service. They only perform
 * authentication/authorization and parse form data; all state validation,
 * persistence, and audit logging lives in moderation-service.ts.
 */
"use server";

import { revalidatePath } from "next/cache";
import { requireAdminPermission } from "@/lib/auth/authorize";
import { moderateProduct, type ModerationAction } from "./moderation-service";

export interface ModerationState {
  error?: string;
}

async function run(
  formData: FormData,
  action: ModerationAction,
): Promise<ModerationState> {
  const ctx = await requireAdminPermission("admin.catalog.moderate");
  if (!ctx) return { error: "Not authorized." };

  const productId = String(formData.get("productId") ?? "");
  const reason =
    action === "REJECT" ? String(formData.get("reason") ?? "").trim() || undefined : undefined;

  const result = await moderateProduct(ctx.userId, productId, action, reason);
  if (result.error) return result;

  revalidatePath("/admin/catalog");
  return {};
}

export async function approveProductAction(
  _prev: ModerationState,
  formData: FormData,
): Promise<ModerationState> {
  return run(formData, "APPROVE");
}

export async function rejectProductAction(
  _prev: ModerationState,
  formData: FormData,
): Promise<ModerationState> {
  return run(formData, "REJECT");
}

export async function suspendProductAction(
  _prev: ModerationState,
  formData: FormData,
): Promise<ModerationState> {
  return run(formData, "SUSPEND");
}

