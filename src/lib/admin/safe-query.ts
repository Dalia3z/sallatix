/**
 * Safe data-access wrapper for admin read operations.
 *
 * When the database (or a connected source) is unavailable, queries return
 * `{ ok: false, reason: "unavailable" }` so the UI can show an honest
 * "not connected" state instead of fabricated metrics.
 */
import { prisma } from "@/lib/db";

export type QueryResult<T> =
  | { ok: true; data: T }
  | { ok: false; reason: "unavailable" };

export async function safeQuery<T>(
  fn: () => Promise<T>,
): Promise<QueryResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (err) {
    console.error(
      "[admin] data source unavailable:",
      err instanceof Error ? err.message : err,
    );
    return { ok: false, reason: "unavailable" };
  }
}

export { prisma };
