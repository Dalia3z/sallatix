import { prisma } from "@/lib/db";
import { formatMinorUnits } from "@/lib/domain/money";
import { orderLinkPath } from "@/lib/order-link";
import { absoluteUrl } from "@/lib/site-url";
import { sendEmail, type EmailResult } from "./mailer";

/**
 * Order confirmation email.
 *
 * This is the only record a buyer keeps of a cash-on-delivery order: there is no
 * payment receipt, and a guest has no account to look the order up in. It goes
 * to the address typed at checkout (Order.contactEmail), which is also the only
 * way to reach a guest about their order.
 *
 * Sent through the existing mailer. With RESEND_API_KEY unset nothing is sent,
 * and that failure is written to the order's own history (an order event with
 * the reason) instead of only to the server log: a mail problem must never fail
 * an order that is already committed, but it must not stay invisible either.
 */

function wrap(bodyHtml: string): string {
  return `<div style="font-family:system-ui,sans-serif;max-width:520px;margin:auto;padding:24px;color:#0e4238">${bodyHtml}</div>`;
}

async function deliver(to: string, subject: string, html: string): Promise<EmailResult> {
  try {
    const result = await sendEmail({ to, subject, html });
    if (!result.ok) {
      console.error("[email] order confirmation failed:", result.error ?? "unknown");
    }
    return result;
  } catch (err) {
    const error = err instanceof Error ? err.message : "Email failed.";
    console.error("[email] order confirmation threw:", error);
    return { ok: false, error };
  }
}

/** Write the confirmation's outcome onto every order it covered. */
async function recordConfirmationOutcome(
  orderIds: string[],
  to: string,
  result: EmailResult,
): Promise<void> {
  if (orderIds.length === 0) return;
  try {
    await prisma.orderEvent.createMany({
      data: orderIds.map((orderId) => ({
        orderId,
        type: result.ok ? "BUYER_CONFIRMATION_SENT" : "BUYER_CONFIRMATION_FAILED",
        source: "SYSTEM",
        metadata: { channel: "EMAIL", to, error: result.error ?? null },
      })),
    });
  } catch (err) {
    console.error(
      "[email] could not record confirmation outcome:",
      err instanceof Error ? err.message : err,
    );
  }
}

/** Confirmation for a cart checkout (one order group, one or more orders). */
export async function sendOrderConfirmationForGroup(groupId: string): Promise<void> {
  const group = await prisma.orderGroup.findUnique({
    where: { id: groupId },
    select: {
      id: true,
      totalMinor: true,
      currency: true,
      orders: {
        select: {
          id: true,
          reference: true,
          totalMinor: true,
          contactEmail: true,
          merchant: { select: { name: true } },
          buyer: { select: { email: true } },
          // Which supplier ships this order: a checkout can produce one order
          // per supplier, and the buyer is told so in plain words.
          items: { select: { product: { select: { herodropSku: true } } } },
        },
      },
    },
  });
  if (!group || group.orders.length === 0) return;

  const to = group.orders[0]?.contactEmail ?? group.orders[0]?.buyer?.email ?? null;
  if (!to) return;

  const link = orderLinkPath({ kind: "group", id: group.id });
  const references = group.orders.map((order) => order.reference).join(", ");

  const result = await deliver(
    to,
    `Your Sallatix order ${references}`,
    wrap(`
      <h2 style="margin:0 0 8px">Thank you for your order</h2>
      <p style="margin:0 0 16px;color:#334155">We received your order and the seller will confirm it shortly.</p>
      <table style="width:100%;border-collapse:collapse;margin:0 0 16px">
        ${group.orders
          .map(
            (order) => `
          <tr>
            <td style="padding:6px 0;border-bottom:1px solid #e2e8f0">${order.merchant.name} · ${order.reference}<br><span style="color:#64748b;font-size:12px">${
              order.items.some((item) => item.product?.herodropSku)
                ? "Shipped by HeroDrop"
                : "Shipped by our warehouse"
            }</span></td>
            <td style="padding:6px 0;border-bottom:1px solid #e2e8f0;text-align:right">${formatMinorUnits(order.totalMinor, group.currency)}</td>
          </tr>`,
          )
          .join("")}
        <tr>
          <td style="padding:8px 0;font-weight:600">Total</td>
          <td style="padding:8px 0;text-align:right;font-weight:600">${formatMinorUnits(group.totalMinor, group.currency)}</td>
        </tr>
      </table>
      <p style="margin:0 0 16px;color:#334155">You pay cash when the order is delivered.</p>
      ${
        link
          ? `<p style="margin:0 0 8px"><a href="${absoluteUrl(link)}" style="background:#187e66;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">View your order</a></p>
             <p style="margin:0;color:#64748b;font-size:12px">Keep this email: the link is how you check the order, and it works without an account.</p>`
          : ""
      }
    `),
  );

  await recordConfirmationOutcome(
    group.orders.map((order) => order.id),
    to,
    result,
  );
}

/** Confirmation for a single-product order (Buy now). */
export async function sendOrderConfirmationForOrder(orderId: string): Promise<void> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      reference: true,
      totalMinor: true,
      currency: true,
      contactEmail: true,
      buyer: { select: { email: true } },
      merchant: { select: { name: true } },
      items: { select: { nameSnapshot: true, quantity: true, lineTotalMinor: true } },
    },
  });
  if (!order) return;

  const to = order.contactEmail ?? order.buyer?.email ?? null;
  if (!to) return;

  const link = orderLinkPath({ kind: "order", id: order.id });

  const result = await deliver(
    to,
    `Your Sallatix order ${order.reference}`,
    wrap(`
      <h2 style="margin:0 0 8px">Thank you for your order</h2>
      <p style="margin:0 0 16px;color:#334155">${order.merchant.name} will confirm it shortly.</p>
      <table style="width:100%;border-collapse:collapse;margin:0 0 16px">
        ${order.items
          .map(
            (item) => `
          <tr>
            <td style="padding:6px 0;border-bottom:1px solid #e2e8f0">${item.nameSnapshot} × ${item.quantity}</td>
            <td style="padding:6px 0;border-bottom:1px solid #e2e8f0;text-align:right">${formatMinorUnits(item.lineTotalMinor, order.currency)}</td>
          </tr>`,
          )
          .join("")}
        <tr>
          <td style="padding:8px 0;font-weight:600">Total</td>
          <td style="padding:8px 0;text-align:right;font-weight:600">${formatMinorUnits(order.totalMinor, order.currency)}</td>
        </tr>
      </table>
      <p style="margin:0 0 16px;color:#334155">You pay cash when the order is delivered.</p>
      ${
        link
          ? `<p style="margin:0 0 8px"><a href="${absoluteUrl(link)}" style="background:#187e66;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">View your order</a></p>
             <p style="margin:0;color:#64748b;font-size:12px">Keep this email: the link is how you check the order, and it works without an account.</p>`
          : ""
      }
    `),
  );

  await recordConfirmationOutcome([order.id], to, result);
}
