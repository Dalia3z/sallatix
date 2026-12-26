import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getOrder, readOrderStatus } from "@/lib/cod/client";

/**
 * COD webhook receiver - a placeholder until the seller agrees to set one.
 *
 * Nothing in the payload is trusted: it is undocumented, carries no signature
 * and no secret is shown on their key, so anyone could post here. A hit is only
 * a hint that something changed; we re-read the order from their API and take
 * the state from there.
 *
 * To switch it on, the webhook URL on the API key has to be set to
 * https://sallatix.vercel.app/api/cod/webhook - that is an account change and
 * needs the seller's word, so it is not done from here.
 */
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let id: string | null = null;
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const data = (body.data ?? body) as Record<string, unknown>;
    const candidate = data?.id ?? data?.order_id ?? data?.orderId;
    if (candidate !== undefined && candidate !== null) id = String(candidate);
  } catch {
    // An unreadable body is fine: we answer 200 so their sender stops retrying,
    // and the poll route catches up on its own.
  }

  if (!id) return NextResponse.json({ received: true });

  const row = await prisma.codOrder.findFirst({ where: { codOrderId: id } });
  if (!row) return NextResponse.json({ received: true });

  try {
    const order = await getOrder(id);
    await prisma.codOrder.update({
      where: { id: row.id },
      data: { lastStatus: readOrderStatus(order), history: order.history ?? [] },
    });
  } catch {
    // Their API being down is not our webhook's problem; the poll will retry.
  }

  return NextResponse.json({ received: true });
}
