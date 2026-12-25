import { notFound, redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/authorize";
import { getBuyerOrder } from "@/lib/commerce/order-queries";
import { formatMinorUnits } from "@/lib/domain/money";
import { autoTone, formatDateTime, StatusBadge } from "@/app/admin/_components/ui";
import { CancelOrderButton } from "./cancel-button";
import { t } from "@/lib/i18n";

const CANCELLABLE = ["PENDING_CONFIRMATION", "CONFIRMED", "AWAITING_SHIPMENT_PREPARATION"];

export default async function BuyerOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const result = await getBuyerOrder(ctx.userId, id);

  if (!result.ok) {
    return (
      <div className="rounded-xl border border-brand-100 bg-surface p-6 text-center text-sm text-brand-900/75">
        {t.account.orderUnavailable}
      </div>
    );
  }
  const order = result.data;
  if (!order) notFound();

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-brand-950">
        {t.order.title} {order.reference}
      </h1>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-brand-900/75">
        <StatusBadge label={order.status} tone={autoTone(order.status)} />
        <span>· {order.paymentMethod === "CASH_ON_DELIVERY" ? t.checkout.cashOnDelivery : order.paymentMethod}</span>
        <span>· {t.account.placedLower} {formatDateTime(order.createdAt)}</span>
      </div>

      <div className="mt-6 rounded-xl border border-brand-100 bg-surface p-6 shadow-sm">
        <h2 className="text-base font-semibold text-brand-950">{t.account.items}</h2>
        <div className="mt-3 space-y-3">
          {order.items.map((item) => (
            <div key={item.id} className="flex items-start justify-between gap-4 text-sm">
              <div>
                <p className="font-medium text-brand-950">
                  {item.quantity}× {item.nameSnapshot}
                </p>
                <p className="text-brand-900/75">
                  {formatMinorUnits(item.unitPriceMinor, item.currency)} {t.account.each}
                </p>
              </div>
              <p className="font-semibold text-brand-950">
                {formatMinorUnits(item.lineTotalMinor, item.currency)}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-4 border-t border-brand-100 pt-4">
          <div className="flex justify-between text-sm text-brand-900/75">
            <span>Subtotal</span>
            <span>{formatMinorUnits(order.subtotalMinor, order.currency)}</span>
          </div>
          <div className="mt-2 flex justify-between text-lg font-semibold text-brand-950">
            <span>Total</span>
            <span>{formatMinorUnits(order.totalMinor, order.currency)}</span>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <div className="rounded-xl border border-brand-100 bg-surface p-6 shadow-sm">
          <h2 className="text-base font-semibold text-brand-950">Shipping address</h2>
          {order.shippingAddress ? (
            <div className="mt-2 text-sm text-brand-900/80">
              <p className="font-medium text-brand-950">{order.shippingAddress.recipientName}</p>
              <p>{order.shippingAddress.line1}{order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ""}</p>
              <p>{order.shippingAddress.city}</p>
              <p>{order.shippingAddress.phone}</p>
            </div>
          ) : (
            <p className="mt-2 text-sm text-brand-900/75">—</p>
          )}
        </div>
        <div className="rounded-xl border border-brand-100 bg-surface p-6 shadow-sm">
          <h2 className="text-base font-semibold text-brand-950">History</h2>
          <ul className="mt-2 space-y-2 text-sm">
            {order.events.map((e) => (
              <li key={e.id} className="text-brand-900/80">
                <span className="font-medium text-brand-950">{e.type}</span>
                <span className="text-brand-900/75"> · {formatDateTime(e.createdAt)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {CANCELLABLE.includes(order.status) ? (
        <CancelOrderButton orderId={order.id} />
      ) : null}
    </div>
  );
}
