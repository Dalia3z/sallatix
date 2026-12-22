"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getAuthContext } from "@/lib/auth/authorize";
import { canTransition, type OrderState } from "@/lib/domain/order-state";
import { recordCodSettlement } from "./cod-settlement";

/** The livreur's next logical step for each delivery state. */
const NEXT_DELIVERY_STATE: Partial<Record<OrderState, OrderState>> = {
  READY_FOR_PICKUP: "SHIPMENT_REQUESTED",
  SHIPMENT_REQUESTED: "SHIPPED",
  SHIPPED: "IN_TRANSIT",
  IN_TRANSIT: "DELIVERED",
  DELIVERY_ATTEMPTED: "DELIVERED",
};

interface DeliveryState {
  error?: string;
}

/**
 * Advance an order's delivery state (livreur role only). The next state is
 * derived server-side from the current state and validated against the order
 * state machine.
 */
export async function advanceDeliveryAction(
  _prev: DeliveryState,
  formData: FormData,
): Promise<DeliveryState> {
  const ctx = await getAuthContext();
  if (!ctx || ctx.role !== "CARRIER_OPERATOR") {
    return { error: "Not authorized." };
  }

  const orderId = String(formData.get("orderId") ?? "");
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, status: true },
  });
  if (!order) return { error: "Delivery not found." };

  const from = order.status as OrderState;
  const next = NEXT_DELIVERY_STATE[from];
  if (!next) return { error: "No next step for this delivery." };
  if (!canTransition(from, next)) {
    return { error: "This delivery cannot be advanced from its current state." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.order.update({ where: { id: order.id }, data: { status: next } });
      await tx.orderEvent.create({
        data: {
          orderId: order.id,
          type: "DELIVERY_UPDATED",
          previousState: from,
          newState: next,
          source: "CARRIER",
          actorId: ctx.userId,
        },
      });
      // A delivered COD order is money the courier now owes the seller.
      if (next === "DELIVERED") await recordCodSettlement(tx, order.id);
    });
  } catch {
    return { error: "Could not update the delivery. Please try again." };
  }

  revalidatePath("/livreur");
  revalidatePath(`/livreur/orders/${order.id}`);
  redirect(`/livreur/orders/${order.id}`);
}
