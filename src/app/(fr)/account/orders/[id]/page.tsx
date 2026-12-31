import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/authorize";
import { getBuyerOrder } from "@/lib/commerce/order-queries";
import { formatMinorUnits } from "@/lib/domain/money";
import { formatDateTime } from "@/app/(fr)/admin/_components/ui";
import { OrderStateBadge, orderStateLabel } from "@/components/order-status";
import { CancelOrderButton } from "./cancel-button";
import { getT, localePath, type Locale } from "@/lib/i18n";

const CANCELLABLE = ["PENDING_CONFIRMATION", "CONFIRMED", "AWAITING_SHIPMENT_PREPARATION"];

export default async function BuyerOrderDetailPage({
  params,
  locale = "fr",
}: {
  params: Promise<{ id: string }>;
  locale?: Locale;
}) {
  const t = getT(locale);
  const { id } = await params;
  const ctx = await getAuthContext();
  if (!ctx) redirect(localePath(locale, "/login"));

  const result = await getBuyerOrder(ctx.userId, id);

  if (!result.ok) {
    return (
      <div className="rounded-md border border-sand-200 bg-surface p-6 text-center text-body text-sand-700">
        {t.account.orderUnavailable}
      </div>
    );
  }
  const order = result.data;
  if (!order) notFound();

  return (
    <div>
      <Link
        href={localePath(locale, "/account/orders")}
        className="text-meta text-sand-600 underline decoration-sand-300 underline-offset-4 hover:text-ink"
      >
        {t.account.myOrders}
      </Link>
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-3 border-b border-sand-200 pb-4">
        <h1 className="font-display text-title font-semibold tracking-tight text-ink">
          {order.reference}
        </h1>
        <OrderStateBadge state={order.status} />
      </div>
      <p className="mt-3 text-meta text-sand-600">
        {t.account.placedLower} {formatDateTime(order.createdAt)}
        {" · "}
        {order.paymentMethod === "CASH_ON_DELIVERY"
          ? t.checkout.cashOnDelivery
          : order.paymentMethod}
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <section className="rounded-md border border-sand-200 bg-surface p-5 lg:col-span-7">
          <h2 className="text-meta font-semibold uppercase tracking-[0.12em] text-sand-600">
            {t.account.items}
          </h2>
          <ul className="mt-4 divide-y divide-sand-200">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-4 py-3 text-body">
                <div>
                  <p className="font-medium text-ink">
                    {item.quantity}× {item.nameSnapshot}
                  </p>
                  <p className="mt-0.5 text-meta text-sand-600">
                    {formatMinorUnits(item.unitPriceMinor, item.currency)} {t.account.each}
                  </p>
                </div>
                <p className="shrink-0 font-medium tabular-nums text-ink">
                  {formatMinorUnits(item.lineTotalMinor, item.currency)}
                </p>
              </li>
            ))}
          </ul>
          <div className="mt-2 space-y-1.5 border-t border-sand-200 pt-4 text-body">
            <div className="flex justify-between">
              <span className="text-sand-600">{t.account.subtotal}</span>
              <span className="tabular-nums text-ink">
                {formatMinorUnits(order.subtotalMinor, order.currency)}
              </span>
            </div>
            <div className="flex items-baseline justify-between pt-1">
              <span className="text-body font-semibold text-ink">{t.account.total}</span>
              <span className="font-display text-lead font-semibold tabular-nums text-clay-600">
                {formatMinorUnits(order.totalMinor, order.currency)}
              </span>
            </div>
          </div>
        </section>

        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-md border border-sand-200 bg-surface p-5">
            <h2 className="text-meta font-semibold uppercase tracking-[0.12em] text-sand-600">
              {t.account.shippingAddress}
            </h2>
            {order.shippingAddress ? (
              <div className="mt-3 space-y-0.5 text-body text-sand-700">
                <p className="font-medium text-ink">{order.shippingAddress.recipientName}</p>
                <p>
                  {order.shippingAddress.line1}
                  {order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ""}
                </p>
                <p>{order.shippingAddress.city}</p>
                <p className="tabular-nums">{order.shippingAddress.phone}</p>
              </div>
            ) : (
              <p className="mt-3 text-body text-sand-600">—</p>
            )}
          </section>

          <section className="rounded-md border border-sand-200 bg-surface p-5">
            <h2 className="text-meta font-semibold uppercase tracking-[0.12em] text-sand-600">
              {t.account.history}
            </h2>
            {order.events.length === 0 ? (
              <p className="mt-3 text-body text-sand-600">{t.account.noHistory}</p>
            ) : (
              <ol className="mt-3 space-y-3">
                {order.events.map((e) => (
                  <li key={e.id} className="border-s-2 border-sand-200 ps-3 text-body">
                    <p className="text-ink">{orderStateLabel(e.newState ?? e.type)}</p>
                    <p className="text-meta text-sand-600">{formatDateTime(e.createdAt)}</p>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>

      {CANCELLABLE.includes(order.status) ? (
        <CancelOrderButton orderId={order.id} />
      ) : null}
    </div>
  );
}
