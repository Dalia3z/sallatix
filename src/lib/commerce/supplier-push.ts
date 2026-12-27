/**
 * Which supplier a confirmed order belongs to, and the push that follows it.
 *
 * The store orders from two suppliers now: COD Solutions for the general
 * catalogue and HeroDrop for the electronics. A product carries the SKU of the
 * supplier it is sourced from - codSku or herodropSku - so the order itself
 * decides where it goes. No setting, no guessing by name.
 *
 * An order that mixes the two cannot be delivered by either supplier in one
 * shipment, so it is recorded as a failure on both panels with a readable
 * reason instead of being sent half-filled.
 */

import { prisma } from "@/lib/db";
import { pushOrderToCod } from "@/lib/cod/push-order";
import { pushOrderToHerodrop } from "@/lib/herodrop/push-order";

export type OrderSupplier = "COD" | "HERODROP" | "MIXED";

type SupplierItem = { codSku: string | null; herodropSku: string | null };

/**
 * A HeroDrop item anywhere makes it a HeroDrop order, because a COD push cannot
 * carry it: the COD catalogue has no such product. An order with both kinds is
 * mixed, and it is the only case that goes nowhere.
 */
export function classifyOrder(items: SupplierItem[]): OrderSupplier {
  const herodrop = items.filter((item) => item.herodropSku).length;
  const cod = items.filter((item) => !item.herodropSku && item.codSku).length;
  if (herodrop > 0 && cod > 0) return "MIXED";
  if (herodrop > 0) return "HERODROP";
  return "COD";
}

export type SupplierPushResult =
  | { supplier: "COD"; ok: boolean; reason?: string }
  | { supplier: "HERODROP"; ok: boolean; reason?: string }
  | { supplier: "MIXED"; ok: false; reason: string };

const MIXED_REASON =
  "This order has both a COD Solutions product and a HeroDrop product, and neither supplier can deliver the other's item. Split it into two orders and confirm them separately.";

export async function pushOrderToSupplier(orderId: string): Promise<SupplierPushResult> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { items: { select: { product: { select: { codSku: true, herodropSku: true } } } } },
  });
  if (!order) return { supplier: "COD", ok: false, reason: "Order not found." };

  const supplier = classifyOrder(
    order.items.map((item) => ({
      codSku: item.product?.codSku ?? null,
      herodropSku: item.product?.herodropSku ?? null,
    })),
  );

  if (supplier === "HERODROP") {
    const push = await pushOrderToHerodrop(orderId);
    return { supplier: "HERODROP", ok: push.ok, reason: push.ok ? undefined : push.reason };
  }

  if (supplier === "MIXED") {
    await Promise.all([
      prisma.codOrder.upsert({
        where: { orderId },
        create: { orderId, state: "FAILED", lastError: MIXED_REASON },
        update: { state: "FAILED", lastError: MIXED_REASON },
      }),
      prisma.herodropOrder.upsert({
        where: { orderId },
        create: { orderId, state: "FAILED", lastError: MIXED_REASON },
        update: { state: "FAILED", lastError: MIXED_REASON },
      }),
    ]);
    return { supplier: "MIXED", ok: false, reason: MIXED_REASON };
  }

  const push = await pushOrderToCod(orderId);
  return { supplier: "COD", ok: push.ok, reason: push.ok ? undefined : push.reason };
}
