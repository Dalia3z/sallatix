import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { CodApiError, getOrder, latestState } from "@/lib/cod/client";

/**
 * Refresh the COD status of orders we already pushed.
 *
 * Called by a scheduler (Vercel cron or anything that can send the header).
 * Their API allows 60 requests a minute, so one run reads at most 50 orders and
 * stops on the first rate-limit answer instead of hammering.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.COD_CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "COD_CRON_SECRET is not configured." }, { status: 503 });
  }
  if (request.headers.get("x-cod-cron-secret") !== secret) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const rows = await prisma.codOrder.findMany({
    where: { state: "PUSHED", codOrderId: { not: null } },
    orderBy: { updatedAt: "asc" },
    take: 50,
  });

  let updated = 0;
  let stopped: string | null = null;
  for (const row of rows) {
    try {
      const order = await getOrder(row.codOrderId!);
      await prisma.codOrder.update({
        where: { id: row.id },
        data: { lastStatus: latestState(order), history: order.history ?? undefined },
      });
      updated += 1;
    } catch (error) {
      if (error instanceof CodApiError && error.code === "rate_limited") {
        stopped = "rate_limited";
        break;
      }
      if (error instanceof CodApiError && error.code === "not_found") {
        await prisma.codOrder.update({
          where: { id: row.id },
          data: { lastError: "COD no longer knows this order." },
        });
        continue;
      }
      stopped = error instanceof CodApiError ? error.message : "unexpected error";
      break;
    }
  }

  return NextResponse.json({ checked: rows.length, updated, stopped });
}
