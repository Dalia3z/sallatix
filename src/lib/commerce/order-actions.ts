/**
 * Order Server Actions: checkout creation and lifecycle transitions.
 *
 * Prices, totals, seller identity, and state transitions are always computed
 * or validated server-side — never from client input. Order creation, item
 * snapshots, and inventory reservation happen in one database transaction.
 */
"use server";

import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import {
  ATTRIBUTION_COOKIE,
  decodeAttribution,
  readGaClientId,
} from "@/lib/attribution";
import { redirect } from "next/navigation";
import type { Prisma } from "@/generated/prisma/client";
import { resolveUnitPriceMinor } from "@/lib/catalog/price";
import { prisma } from "@/lib/db";
import { getAuthContext } from "@/lib/auth/authorize";
import { getSellerMerchant } from "@/lib/auth/seller";
import { writeAuditLog } from "@/lib/auth/audit";
import { multiplyByQuantity } from "@/lib/domain/money";
import { resolveOrderTotals } from "./delivery";
import { orderAttributionColumns } from "./checkout-service";
import { canTransition, type OrderState } from "@/lib/domain/order-state";
import { recordCodSettlement } from "./cod-settlement";
import { nextSellerFulfilmentStep } from "./fulfillment";
import { sendOrderConfirmationForOrder } from "@/lib/email/order-confirmation";
import { notifySellerOfOrder } from "@/lib/notifications/new-order";
import { orderLinkPath } from "@/lib/order-link";
import { releaseInventory, reserveInventory } from "./inventory-db";
import { pushOrderToCod } from "@/lib/cod/push-order";
import { pushOrderToHerodrop } from "@/lib/herodrop/push-order";
import { pushOrderToSupplier } from "./supplier-push";

class OrderError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "OrderError";
    this.code = code;
  }
}

interface OrderFormState {
  error?: string;
}

function generateOrderReference(): string {
  return `ORD-${randomBytes(4).toString("hex").toUpperCase()}`;
}

type Tx = Prisma.TransactionClient;

/** Release every reserved item of an order (idempotent; only on cancellation). */
async function releaseOrderInventory(
  tx: Tx,
  orderId: string,
  reference: string,
): Promise<void> {
  const items = await tx.orderItem.findMany({ where: { orderId } });
  for (const item of items) {
    const inv = await tx.inventoryItem.findFirst({
      where: { productId: item.productId },
    });
    if (inv) await releaseInventory(tx, inv.id, item.quantity, reference);
  }
}

export async function createOrderAction(
  _prev: OrderFormState,
  formData: FormData,
): Promise<OrderFormState> {
  // No account required: a guest can buy with an address and an email.
  const ctx = await getAuthContext();
  const buyerId = ctx?.userId ?? null;

  const productId = String(formData.get("productId") ?? "");
  const variantId = String(formData.get("variantId") ?? "").trim() || null;
  const quantity = Number(String(formData.get("quantity") ?? ""));
  const idempotencyKey = String(formData.get("idempotencyKey") ?? "").trim() || undefined;

  const recipientName = String(formData.get("recipientName") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const line1 = String(formData.get("line1") ?? "").trim();
  const line2 = String(formData.get("line2") ?? "").trim() || undefined;
  const city = String(formData.get("city") ?? "").trim();

  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
    return { error: "Quantity must be a whole number between 1 and 100." };
  }
  if (!recipientName || !phone || !line1 || !city) {
    return {
      error: "Please complete the required shipping information (name, phone, address, city).",
    };
  }
  if (!email || !email.includes("@")) {
    return { error: "Please enter an email address so we can confirm your order." };
  }

  // Idempotency: a retried request with the same key returns the existing order.
  if (idempotencyKey) {
    const existing = await prisma.order.findUnique({
      where: { idempotencyKey },
      select: { id: true },
    });
    if (existing) redirect(`/account/orders/${existing.id}`);
  }

  const reference = generateOrderReference();

  // Same record as the cart checkout: buy-now is one page, but the visit that
  // reached it is the same visit, and the order has to say where it came from.
  const store = await cookies();
  const attribution = decodeAttribution(store.get(ATTRIBUTION_COOKIE)?.value);
  const clientId = readGaClientId(store.get("_ga")?.value);

  let orderId: string;
  try {
    orderId = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findFirst({
        where: { id: productId, status: "PUBLISHED", moderationStatus: "APPROVED" },
        select: {
          id: true,
          name: true,
          sku: true,
          priceMinor: true,
          salePriceMinor: true,
          currency: true,
          merchantId: true,
          merchant: { select: { status: true } },
        },
      });
      if (!product) {
        throw new OrderError("PRODUCT_UNAVAILABLE", "This product is not available for purchase.");
      }
      if (product.merchant.status !== "ACTIVE") {
        throw new OrderError("PRODUCT_UNAVAILABLE", "This product is not available for purchase.");
      }

      // A chosen option must belong to this product, and its price and stock are
      // the option's own - the same rule the cart uses.
      const variant = variantId
        ? await tx.productVariant.findFirst({
            where: { id: variantId, productId: product.id },
            select: { id: true, priceMinor: true },
          })
        : null;
      if (variantId && !variant) {
        throw new OrderError(
          "VARIANT_UNAVAILABLE",
          "The option you chose is no longer available. Please pick another one.",
        );
      }

      const inventory = await tx.inventoryItem.findFirst({
        where: { productId: product.id, variantId: variant?.id ?? null },
      });
      if (!inventory) {
        throw new OrderError("INSUFFICIENT_STOCK", "This product is currently out of stock.");
      }

      const reserved = await reserveInventory(tx, inventory.id, quantity, reference);
      if (!reserved) {
        throw new OrderError("INSUFFICIENT_STOCK", "Not enough stock available for this quantity.");
      }

      const unitPriceMinor = resolveUnitPriceMinor(product, variant?.priceMinor ?? null);
      const subtotalMinor = multiplyByQuantity(
        { amountMinor: unitPriceMinor, currency: product.currency },
        quantity,
      ).amountMinor;
      // The same delivery rule the cart uses; the buyer pays what the rule says.
      const { deliveryFeeMinor, totalMinor } = resolveOrderTotals(subtotalMinor);

      const address = await tx.address.create({
        data: {
          userId: buyerId,
          recipientName,
          phone,
          line1,
          line2,
          city,
          countryCode: "MA",
        },
      });

      const order = await tx.order.create({
        data: {
          reference,
          buyerId,
          contactEmail: email,
          merchantId: product.merchantId,
          status: "PENDING_CONFIRMATION",
          paymentState: "PENDING",
          paymentMethod: "CASH_ON_DELIVERY",
          currency: product.currency,
          subtotalMinor,
          discountMinor: 0,
          deliveryFeeMinor,
          totalMinor,
          shippingAddressId: address.id,
          idempotencyKey,
          ...orderAttributionColumns(attribution, clientId),
        },
      });

      await tx.payment.create({
        data: {
          orderId: order.id,
          method: "CASH_ON_DELIVERY",
          state: "PENDING",
          amountMinor: order.totalMinor,
          currency: order.currency,
        },
      });

      await tx.orderItem.create({
        data: {
          orderId: order.id,
          productId: product.id,
          variantId: variant?.id ?? null,
          nameSnapshot: product.name,
          skuSnapshot: product.sku,
          unitPriceMinor,
          currency: product.currency,
          quantity,
          lineTotalMinor: subtotalMinor,
        },
      });

      await tx.orderEvent.create({
        data: {
          orderId: order.id,
          type: "ORDER_CREATED",
          previousState: null,
          newState: "PENDING_CONFIRMATION",
          source: "BUYER",
          actorId: buyerId,
          metadata: { reference, quantity, variantId: variant?.id ?? null },
        },
      });

      return order.id;
    });
  } catch (err) {
    if (err instanceof OrderError) return { error: err.message };
    console.error("[order] create failed:", err instanceof Error ? err.message : err);
    return { error: "Could not place the order. Please try again." };
  }

  await writeAuditLog({
    actorId: buyerId,
    action: "ORDER_CREATED",
    entityType: "Order",
    entityId: orderId,
    metadata: { reference, guest: buyerId === null },
  });

  // The buyer's only record of a COD order. Awaiting it keeps the send inside
  // the request; the helper swallows failures so mail can never fail the order.
  await sendOrderConfirmationForOrder(orderId);

  // Buy-now is an order like any other: the seller has to hear about it.
  await notifySellerOfOrder(orderId);

  revalidatePath("/account/orders");

  // Same as the cart flow: the signed link is the confirmation, and it works
  // with or without a session.
  const link = orderLinkPath({ kind: "order", id: orderId });
  redirect(link ? `${link}?confirmation=1` : `/account/orders/${orderId}`);
}

// ---------------------------------------------------------------------------
// Lifecycle transitions
// ---------------------------------------------------------------------------

async function requireSellerOrder(
  orderId: string,
): Promise<{ status: string } | { error: string }> {
  const ctx = await getAuthContext();
  if (!ctx) return { error: "You must be signed in." };
  const merchant = await getSellerMerchant(ctx.userId);
  if (!merchant) return { error: "Not authorized." };
  const order = await prisma.order.findFirst({
    where: { id: orderId, merchantId: merchant.id },
    select: { status: true },
  });
  if (!order) return { error: "Order not found." };
  return { status: order.status };
}

async function transitionOrder(
  orderId: string,
  from: string,
  to: OrderState,
  source: string,
  actorId: string,
  type: string,
  releaseStock: boolean,
): Promise<{ error?: string }> {
  if (!canTransition(from as OrderState, to)) {
    return { error: `This order cannot move to ${to} from its current state.` };
  }
  try {
    await prisma.$transaction(async (tx) => {
      await tx.order.update({ where: { id: orderId }, data: { status: to } });
      await tx.orderEvent.create({
        data: { orderId, type, previousState: from, newState: to, source, actorId },
      });
      // A delivered COD order is money the courier now owes the seller.
      if (to === "DELIVERED") await recordCodSettlement(tx, orderId);
      if (releaseStock) {
        const order = await tx.order.findUniqueOrThrow({
          where: { id: orderId },
          select: { reference: true },
        });
        await releaseOrderInventory(tx, orderId, order.reference);
      }
    });
  } catch (err) {
    console.error(`[order] transition ${type} failed:`, err instanceof Error ? err.message : err);
    return { error: "Could not update the order. Please try again." };
  }
  return {};
}

export async function confirmOrderAction(
  _prev: OrderFormState,
  formData: FormData,
): Promise<OrderFormState> {
  const orderId = String(formData.get("orderId") ?? "");
  const ctx = await getAuthContext();
  const seller = ctx ? await requireSellerOrder(orderId) : { error: "You must be signed in." };
  if ("error" in seller) return { error: seller.error };
  const result = await transitionOrder(orderId, seller.status, "CONFIRMED", "SELLER", ctx!.userId, "ORDER_CONFIRMED", false);
  if (result.error) return result;
  await writeAuditLog({ actorId: ctx!.userId, action: "ORDER_CONFIRMED", entityType: "Order", entityId: orderId });

  // Confirmation is the trigger for the supplier, and only confirmation: a
  // submitted order the seller has not confirmed costs money for nothing. The
  // order's own products decide which supplier it goes to - COD Solutions for
  // the general catalogue, HeroDrop for the electronics. A failure here is
  // recorded on the order and shown to the seller; it never undoes the
  // confirmation.
  const push = await pushOrderToSupplier(orderId);
  if (!push.ok) {
    console.error(`[${push.supplier.toLowerCase()}] order ${orderId} confirmed but not sent: ${push.reason}`);
  }

  revalidatePath(`/dashboard/orders/${orderId}`);
  redirect(`/dashboard/orders/${orderId}`);
}

/**
 * Send a confirmed order to COD again, after a failure the seller has seen.
 * Same guards as the first attempt: an order already at COD is not resent, and
 * a previous attempt is looked up before anything is posted.
 */
export async function retryCodPushAction(
  _prev: OrderFormState,
  formData: FormData,
): Promise<OrderFormState> {
  const orderId = String(formData.get("orderId") ?? "");
  const ctx = await getAuthContext();
  const seller = ctx ? await requireSellerOrder(orderId) : { error: "You must be signed in." };
  if ("error" in seller) return { error: seller.error };
  if (seller.status === "PENDING_CONFIRMATION") {
    return { error: "Confirm the order first: COD only receives confirmed orders." };
  }
  const push = await pushOrderToCod(orderId);
  revalidatePath(`/dashboard/orders/${orderId}`);
  if (!push.ok) return { error: push.reason };
  return {};
}

/** The same retry, as a plain form action so the order page can use it directly. */
export async function retryCodPushFormAction(formData: FormData): Promise<void> {
  await retryCodPushAction({}, formData);
}

/**
 * Send a confirmed order to HeroDrop again, after a failure the seller has seen.
 * Safe to press more than once: an order already at HeroDrop is not resent, and
 * their dedupe key is our own order reference.
 */
export async function retryHerodropPushAction(
  _prev: OrderFormState,
  formData: FormData,
): Promise<OrderFormState> {
  const orderId = String(formData.get("orderId") ?? "");
  const ctx = await getAuthContext();
  const seller = ctx ? await requireSellerOrder(orderId) : { error: "You must be signed in." };
  if ("error" in seller) return { error: seller.error };
  if (seller.status === "PENDING_CONFIRMATION") {
    return { error: "Confirm the order first: HeroDrop only receives confirmed orders." };
  }
  const push = await pushOrderToHerodrop(orderId);
  revalidatePath(`/dashboard/orders/${orderId}`);
  if (!push.ok) return { error: push.reason };
  return {};
}

/** The same retry, as a plain form action so the order page can use it directly. */
export async function retryHerodropPushFormAction(formData: FormData): Promise<void> {
  await retryHerodropPushAction({}, formData);
}

export async function startFulfillmentAction(
  _prev: OrderFormState,
  formData: FormData,
): Promise<OrderFormState> {
  const orderId = String(formData.get("orderId") ?? "");
  const ctx = await getAuthContext();
  const seller = ctx ? await requireSellerOrder(orderId) : { error: "You must be signed in." };
  if ("error" in seller) return { error: seller.error };
  const result = await transitionOrder(orderId, seller.status, "AWAITING_SHIPMENT_PREPARATION", "SELLER", ctx!.userId, "FULFILLMENT_STARTED", false);
  if (result.error) return result;
  await writeAuditLog({ actorId: ctx!.userId, action: "FULFILLMENT_STARTED", entityType: "Order", entityId: orderId });
  revalidatePath(`/dashboard/orders/${orderId}`);
  redirect(`/dashboard/orders/${orderId}`);
}

/**
 * Advance an order one fulfilment step (seller). The next state is derived
 * server-side from the current state and validated by the order state machine;
 * the client only sends the order id.
 */
export async function advanceFulfillmentAction(
  _prev: OrderFormState,
  formData: FormData,
): Promise<OrderFormState> {
  const orderId = String(formData.get("orderId") ?? "");
  const ctx = await getAuthContext();
  const seller = ctx ? await requireSellerOrder(orderId) : { error: "You must be signed in." };
  if ("error" in seller) return { error: seller.error };

  const step = nextSellerFulfilmentStep(seller.status);
  if (!step) return { error: "This order has no further fulfilment step." };

  const type = `ORDER_${step.next}`;
  const result = await transitionOrder(orderId, seller.status, step.next, "SELLER", ctx!.userId, type, false);
  if (result.error) return result;
  await writeAuditLog({ actorId: ctx!.userId, action: type, entityType: "Order", entityId: orderId });
  revalidatePath(`/dashboard/orders/${orderId}`);
  revalidatePath("/dashboard/orders");
  redirect(`/dashboard/orders/${orderId}`);
}

/**
 * Cancel an order the seller will not fulfil (seller).
 *
 * A cash-on-delivery store takes orders from anyone who types a phone number:
 * a wrong number, a duplicate, a prank, or a buyer who changed their mind
 * before dispatch. Until now the only action on a fresh order was "Confirm
 * order", so an order the seller could not fulfil stayed in
 * PENDING_CONFIRMATION for ever and its stock stayed reserved. The order state
 * machine decides which states may reach CANCELLED; the client sends only the
 * order id.
 */
export async function cancelSellerOrderAction(
  _prev: OrderFormState,
  formData: FormData,
): Promise<OrderFormState> {
  const orderId = String(formData.get("orderId") ?? "");
  const ctx = await getAuthContext();
  const seller = ctx ? await requireSellerOrder(orderId) : { error: "You must be signed in." };
  if ("error" in seller) return { error: seller.error };
  const result = await transitionOrder(orderId, seller.status, "CANCELLED", "SELLER", ctx!.userId, "ORDER_CANCELLED", true);
  if (result.error) return result;
  await writeAuditLog({ actorId: ctx!.userId, action: "ORDER_CANCELLED", entityType: "Order", entityId: orderId });
  revalidatePath(`/dashboard/orders/${orderId}`);
  revalidatePath("/dashboard/orders");
  redirect(`/dashboard/orders/${orderId}`);
}

export async function approveCancellationAction(
  _prev: OrderFormState,
  formData: FormData,
): Promise<OrderFormState> {
  const orderId = String(formData.get("orderId") ?? "");
  const ctx = await getAuthContext();
  const seller = ctx ? await requireSellerOrder(orderId) : { error: "You must be signed in." };
  if ("error" in seller) return { error: seller.error };
  const result = await transitionOrder(orderId, seller.status, "CANCELLED", "SELLER", ctx!.userId, "ORDER_CANCELLED", true);
  if (result.error) return result;
  await writeAuditLog({ actorId: ctx!.userId, action: "ORDER_CANCELLED", entityType: "Order", entityId: orderId });
  revalidatePath(`/dashboard/orders/${orderId}`);
  redirect(`/dashboard/orders/${orderId}`);
}

export async function cancelOrderAction(
  _prev: OrderFormState,
  formData: FormData,
): Promise<OrderFormState> {
  const ctx = await getAuthContext();
  if (!ctx) return { error: "You must be signed in." };

  const orderId = String(formData.get("orderId") ?? "");
  const order = await prisma.order.findFirst({
    where: { id: orderId, buyerId: ctx.userId },
    select: { id: true, status: true, reference: true },
  });
  if (!order) return { error: "Order not found." };

  const from = order.status as OrderState;
  let target: OrderState;
  if (from === "PENDING_CONFIRMATION") {
    target = "CANCELLED";
  } else if (from === "CONFIRMED" || from === "AWAITING_SHIPMENT_PREPARATION") {
    target = "CANCELLATION_REQUESTED";
  } else {
    return { error: "This order can no longer be cancelled." };
  }

  if (!canTransition(from, target)) {
    return { error: "This order cannot be cancelled from its current state." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.order.update({ where: { id: order.id }, data: { status: target } });
      await tx.orderEvent.create({
        data: {
          orderId: order.id,
          type: target === "CANCELLED" ? "ORDER_CANCELLED" : "CANCELLATION_REQUESTED",
          previousState: from,
          newState: target,
          source: "BUYER",
          actorId: ctx.userId,
        },
      });
      if (target === "CANCELLED") {
        await releaseOrderInventory(tx, order.id, order.reference);
      }
    });
  } catch (err) {
    console.error("[order] cancel failed:", err instanceof Error ? err.message : err);
    return { error: "Could not cancel the order. Please try again." };
  }

  await writeAuditLog({
    actorId: ctx.userId,
    action: target === "CANCELLED" ? "ORDER_CANCELLED" : "CANCELLATION_REQUESTED",
    entityType: "Order",
    entityId: order.id,
  });

  revalidatePath(`/account/orders/${order.id}`);
  redirect(`/account/orders/${order.id}`);
}


