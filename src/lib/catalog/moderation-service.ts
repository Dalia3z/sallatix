/**
 * Moderation core (framework-agnostic, testable). The Server Action wrapper in
 * moderation-actions.ts performs authentication/authorization and delegates to
 * these functions, which enforce state transitions, persist changes, and write
 * moderation history + audit records.
 */
import { prisma } from "@/lib/db";
import { writeAuditLog } from "@/lib/auth/audit";

export type ModerationAction = "APPROVE" | "REJECT" | "SUSPEND";

export async function moderateProduct(
  actorId: string,
  productId: string,
  action: ModerationAction,
  reason?: string,
): Promise<{ error?: string }> {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, status: true, moderationStatus: true },
  });
  if (!product) return { error: "Product not found." };

  let newStatus = product.status;
  let newModeration: "APPROVED" | "REJECTED" | "FLAGGED" | "PENDING";

  if (action === "APPROVE") {
    if (!["PENDING", "FLAGGED"].includes(product.moderationStatus)) {
      return { error: "This product is not awaiting moderation." };
    }
    newModeration = "APPROVED";
  } else if (action === "REJECT") {
    if (!["PENDING", "FLAGGED"].includes(product.moderationStatus)) {
      return { error: "This product is not awaiting moderation." };
    }
    if (!reason) return { error: "A rejection reason is required." };
    newModeration = "REJECTED";
  } else {
    if (product.status !== "PUBLISHED" || product.moderationStatus !== "APPROVED") {
      return { error: "Only published, approved products can be suspended." };
    }
    newStatus = "ARCHIVED";
    newModeration = "FLAGGED";
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id: product.id },
        data: { status: newStatus, moderationStatus: newModeration },
      });
      await tx.productModerationRecord.create({
        data: {
          productId: product.id,
          status: newModeration,
          reason: reason ?? null,
          actorId,
        },
      });
    });
  } catch (err) {
    console.error("[moderation] failed:", err instanceof Error ? err.message : err);
    return { error: "Could not update the product. Please try again." };
  }

  await writeAuditLog({
    actorId,
    action: `PRODUCT_${action}`,
    entityType: "Product",
    entityId: product.id,
    metadata: { reason: reason ?? null },
  });

  return {};
}
