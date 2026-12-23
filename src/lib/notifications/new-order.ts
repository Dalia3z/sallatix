import { prisma } from "@/lib/db";
import { formatMinorUnits } from "@/lib/domain/money";
import { sendEmail } from "@/lib/email/mailer";
import { orderLinkPath } from "@/lib/order-link";
import { absoluteUrl } from "@/lib/site-url";

/**
 * Seller notification for a new order.
 *
 * A new order must reach the person who has to ship it, and the fact that it
 * did (or did not) must be on the record:
 *
 * - an in-app Notification row, which is what /admin/notifications lists;
 * - an email attempt to the store owner, whose outcome is written to a
 *   NotificationDeliveryAttempt row and to the order's own event history.
 *
 * Nothing here may fail an order that is already committed: every step is
 * guarded, and a failed send is recorded rather than thrown.
 *
 * Who receives it:
 * - SALLATIX_SELLER_NOTIFY_EMAIL when it is set;
 * - while the From is Resend's test sender (onboarding@resend.dev), the Resend
 *   account owner's address — the test sender delivers there and nowhere else,
 *   and any other recipient is rejected by Resend;
 * - otherwise the store owner's account email.
 *
 * So a verified domain (SALLATIX_SELLER_NOTIFY_FROM on that domain) is what
 * moves the notification onto the store owner's own address.
 */

const TEST_FROM = "Sallatix <onboarding@resend.dev>";
const TEST_SENDER_RECIPIENT = "aissabssila1@gmail.com";

function sellerFrom(): string {
  return process.env.SALLATIX_SELLER_NOTIFY_FROM ?? TEST_FROM;
}

function sellerRecipient(ownerEmail: string): string {
  const override = (process.env.SALLATIX_SELLER_NOTIFY_EMAIL ?? "").trim();
  if (override) return override;
  if (sellerFrom() === TEST_FROM) return TEST_SENDER_RECIPIENT;
  return ownerEmail.trim();
}

function isUniqueViolation(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    (err as { code?: string }).code === "P2002"
  );
}

/** Create one Notification row, tolerating a repeat for the same order. */
async function createNotification(input: {
  userId: string;
  channel: "IN_APP" | "EMAIL";
  type: string;
  title: string;
  body: string;
  status: "PENDING" | "SENT" | "FAILED";
  idempotencyKey: string;
}): Promise<{ id: string } | null> {
  try {
    return await prisma.notification.create({
      data: {
        ...input,
        sentAt: input.status === "SENT" ? new Date() : null,
      },
      select: { id: true },
    });
  } catch (err) {
    if (!isUniqueViolation(err)) {
      console.error(
        "[notify] could not create notification:",
        err instanceof Error ? err.message : err,
      );
    }
    return null;
  }
}

function notificationHtml(input: {
  orderUrl: string | null;
  reference: string;
  amount: string;
  items: string;
  buyerName: string;
  buyerPhone: string;
  buyerEmail: string;
  address: string;
}): string {
  return `<div style="font-family:system-ui,sans-serif;max-width:560px;margin:auto;padding:24px;color:#0e4238">
    <h2 style="margin:0 0 8px">New order ${input.reference}</h2>
    <p style="margin:0 0 16px;color:#334155">${input.amount} to collect on delivery.</p>
    <table style="width:100%;border-collapse:collapse;margin:0 0 16px;font-size:14px">
      <tr><td style="padding:6px 0;border-bottom:1px solid #e2e8f0">Items</td><td style="padding:6px 0;border-bottom:1px solid #e2e8f0;text-align:right">${input.items}</td></tr>
      <tr><td style="padding:6px 0;border-bottom:1px solid #e2e8f0">Customer</td><td style="padding:6px 0;border-bottom:1px solid #e2e8f0;text-align:right">${input.buyerName}</td></tr>
      <tr><td style="padding:6px 0;border-bottom:1px solid #e2e8f0">Phone</td><td style="padding:6px 0;border-bottom:1px solid #e2e8f0;text-align:right">${input.buyerPhone}</td></tr>
      <tr><td style="padding:6px 0;border-bottom:1px solid #e2e8f0">Email</td><td style="padding:6px 0;border-bottom:1px solid #e2e8f0;text-align:right">${input.buyerEmail}</td></tr>
      <tr><td style="padding:6px 0">Deliver to</td><td style="padding:6px 0;text-align:right">${input.address}</td></tr>
    </table>
    <p style="margin:0 0 16px;color:#334155">Confirm the order with the customer by phone or WhatsApp.</p>
    ${
      input.orderUrl
        ? `<p style="margin:0"><a href="${input.orderUrl}" style="background:#187e66;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">Open the order</a></p>`
        : ""
    }
  </div>`;
}

/** Notify the seller about one order. Never throws. */
export async function notifySellerOfOrder(orderId: string): Promise<void> {
  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        reference: true,
        totalMinor: true,
        currency: true,
        contactEmail: true,
        group: {
          select: {
            id: true,
            shippingAddress: {
              select: {
                recipientName: true,
                phone: true,
                line1: true,
                line2: true,
                city: true,
              },
            },
          },
        },
        merchant: {
          select: {
            name: true,
            ownerId: true,
            owner: { select: { email: true } },
          },
        },
        items: { select: { nameSnapshot: true, quantity: true } },
      },
    });
    if (!order) return;

    const amount = formatMinorUnits(order.totalMinor, order.currency);
    const items = order.items
      .map((item) => `${item.quantity}× ${item.nameSnapshot}`)
      .join(", ");
    const ship = order.group?.shippingAddress ?? null;
    const address = ship
      ? [
          ship.recipientName,
          ship.line1,
          ship.line2,
          ship.city,
          ship.phone,
        ]
          .filter(Boolean)
          .join(", ")
      : "address on the order";
    const buyerName = ship?.recipientName ?? "Customer";
    const buyerPhone = ship?.phone ?? "not given";
    const buyerEmail = order.contactEmail ?? "not given";
    const link = order.group
      ? orderLinkPath({ kind: "group", id: order.group.id })
      : orderLinkPath({ kind: "order", id: order.id });
    const orderUrl = link ? absoluteUrl(link) : null;
    const title = `New order ${order.reference} — ${amount}`;
    const body = [
      `${buyerName} · ${buyerPhone} · ${buyerEmail}`,
      `Items: ${items}`,
      `Deliver to: ${address}`,
      orderUrl ? `Order: ${orderUrl}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    // 1. In-app record: this is the row /admin/notifications lists.
    await createNotification({
      userId: order.merchant.ownerId,
      channel: "IN_APP",
      type: "ORDER_CREATED",
      title,
      body,
      status: "SENT",
      idempotencyKey: `order-created:${order.id}:in-app`,
    });

    // 2. Email attempt, at most once per order.
    const emailKey = `order-created:${order.id}:email`;
    const alreadyAttempted = await prisma.notification.findUnique({
      where: { idempotencyKey: emailKey },
      select: { id: true },
    });
    if (alreadyAttempted) return;

    const pending = await createNotification({
      userId: order.merchant.ownerId,
      channel: "EMAIL",
      type: "ORDER_CREATED",
      title,
      body,
      status: "PENDING",
      idempotencyKey: emailKey,
    });
    if (!pending) return;

    const to = sellerRecipient(order.merchant.owner.email);

    const result = await sendEmail({
      to,
      from: sellerFrom(),
      subject: `New order ${order.reference} — ${amount}`,
      html: notificationHtml({
        orderUrl,
        reference: order.reference,
        amount,
        items,
        buyerName,
        buyerPhone,
        buyerEmail,
        address,
      }),
    });

    await prisma.notification.update({
      where: { id: pending.id },
      data: {
        status: result.ok ? "SENT" : "FAILED",
        sentAt: result.ok ? new Date() : null,
      },
    });
    await prisma.notificationDeliveryAttempt.create({
      data: {
        notificationId: pending.id,
        provider: "resend",
        success: result.ok,
        error: result.error ?? null,
      },
    });

    // 3. The order carries the outcome too, so the seller's own order history
    //    says whether they were told.
    await prisma.orderEvent.create({
      data: {
        orderId: order.id,
        type: result.ok ? "SELLER_NOTIFIED" : "SELLER_NOTIFICATION_FAILED",
        source: "SYSTEM",
        metadata: {
          channel: "EMAIL",
          to,
          error: result.error ?? null,
          notificationId: pending.id,
        },
      },
    });
  } catch (err) {
    console.error(
      "[notify] seller notification failed:",
      err instanceof Error ? err.message : err,
    );
  }
}

/** Notify the seller about every order in a cart checkout group. Never throws. */
export async function notifySellerOfNewOrder(groupId: string): Promise<void> {
  try {
    const group = await prisma.orderGroup.findUnique({
      where: { id: groupId },
      select: { orders: { select: { id: true } } },
    });
    if (!group) return;
    for (const order of group.orders) {
      await notifySellerOfOrder(order.id);
    }
  } catch (err) {
    console.error(
      "[notify] seller notification failed:",
      err instanceof Error ? err.message : err,
    );
  }
}
