import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { CodApiError, getOrder, listOrders, readOrderStatus, type CodOrder } from "@/lib/cod/client";

/**
 * Refresh the COD status of orders we already pushed.
 *
 * Runs on a schedule: Vercel Cron calls it once a day (see the `crons` entry in
 * vercel.json). Nothing on COD's side is needed for this - their key carries no
 * webhook URL, and this route asks them for the state instead of waiting to be
 * told. A manual run with the `x-cod-cron-secret` header still works.
 *
 * Their API allows 60 requests a minute, so one run reads at most 50 orders and
 * stops on the first rate-limit answer instead of hammering.
 *
 * The status itself is read defensively: the single-order response does not
 * always carry the history that holds the state, so when it comes back without
 * a readable status we read the order list once (one request for up to 50
 * orders) and take it from there. A run that reads an order always records
 * that it was read, so the seller is never told "not read yet" after a read
 * that simply found nothing.
 */
export const dynamic = "force-dynamic";

/**
 * Two ways in, and no third: the header a manual run sends, and the bearer token
 * Vercel attaches to a scheduled run. Neither secret configured means the route
 * stays shut, so a deployment that was never set up answers 503 rather than
 * running open.
 */
function authorised(request: Request): boolean {
  const manual = process.env.COD_CRON_SECRET;
  if (manual && request.headers.get("x-cod-cron-secret") === manual) return true;
  // Vercel Cron adds "Authorization: Bearer <CRON_SECRET>" to every scheduled
  // call once CRON_SECRET is set on the project.
  const cron = process.env.CRON_SECRET;
  if (cron && request.headers.get("authorization") === `Bearer ${cron}`) return true;
  return false;
}

export async function GET(request: Request) {
  if (!process.env.COD_CRON_SECRET && !process.env.CRON_SECRET) {
    return NextResponse.json(
      { error: "Neither COD_CRON_SECRET nor CRON_SECRET is configured." },
      { status: 503 },
    );
  }
  if (!authorised(request)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const rows = await prisma.codOrder.findMany({
    where: { state: "PUSHED", codOrderId: { not: null } },
    orderBy: { updatedAt: "asc" },
    take: 50,
  });

  let updated = 0;
  let withStatus = 0;
  let stopped: string | null = null;
  // Fetched at most once per run, and only if a single-order response lacks a
  // readable status.
  let listed: CodOrder[] | null = null;

  for (const row of rows) {
    try {
      const order = await getOrder(row.codOrderId!);
      let history = order.history;
      let status = readOrderStatus(order);

      if (!status) {
        if (listed === null) listed = await listOrders();
        const match = listed.find((candidate) => String(candidate.id) === String(row.codOrderId));
        if (match) {
          history = match.history ?? history;
          status = readOrderStatus(match);
        }
      }

      await prisma.codOrder.update({
        where: { id: row.id },
        // An empty array is the record that this order has been read: a null
        // history means no read has happened yet.
        data: { lastStatus: status, history: history ?? [] },
      });
      updated += 1;
      if (status) withStatus += 1;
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

  return NextResponse.json({ checked: rows.length, updated, withStatus, stopped });
}
