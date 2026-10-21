/**
 * Append-only audit logging.
 *
 * This module only ever creates audit records — it exposes no update/delete
 * path, so historical records cannot be silently rewritten through application
 * code. For defense in depth, the deployment guide documents revoking
 * UPDATE/DELETE on `audit_logs` at the database level (append-only table).
 */
import { prisma } from "@/lib/db";

export interface AuditEntry {
  actorId?: string | null;
  action: string;
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
}

export async function writeAuditLog(entry: AuditEntry): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: entry.actorId ?? null,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        metadata: (entry.metadata as object | undefined) ?? undefined,
        ipAddress: entry.ipAddress ?? null,
      },
    });
  } catch (err) {
    // Audit-write failure must not break the primary operation, but is logged.
    console.error(
      "[audit] failed to write audit log:",
      err instanceof Error ? err.message : err,
    );
  }
}
