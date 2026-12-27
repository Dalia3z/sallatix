import Link from "next/link";
import { notFound } from "next/navigation";
import { getDeliveryOrder } from "@/lib/commerce/order-queries";
import { formatMinorUnits } from "@/lib/domain/money";
import { autoTone, formatDateTime, StatusBadge } from "@/app/(fr)/admin/_components/ui";
import { AdvanceDeliveryButton } from "./advance-button";

export const dynamic = "force-dynamic";

export default async function DeliveryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await getDeliveryOrder(id);
  if (!result.ok || !result.data) notFound();
  const order = result.data;

  return (
    <div>
      <nav className="text-sm text-brand-900/60">
        <Link href="/livreur" className="hover:text-brand-900">
          Deliveries
        </Link>
        {" / "}
        <span className="text-brand-900">{order.reference}</span>
      </nav>

      <div className="mt-4 flex items-center gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-brand-950">
          {order.reference}
        </h1>
        <StatusBadge label={order.status} tone={autoTone(order.status)} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-brand-100 bg-surface p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-brand-950">Items</h2>
          <ul className="mt-3 space-y-2 text-sm text-brand-900/80">
            {order.items.map((item) => (
              <li key={item.id} className="flex justify-between">
                <span>
                  {item.nameSnapshot} × {item.quantity}
                </span>
                <span>{formatMinorUnits(item.lineTotalMinor, item.currency)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between border-t border-brand-100 pt-3 text-sm">
            <span className="text-brand-900/70">Collect (cash on delivery)</span>
            <span className="font-bold text-brand-950">
              {formatMinorUnits(order.totalMinor, order.currency)}
            </span>
          </div>
        </section>

        <section className="rounded-2xl border border-brand-100 bg-surface p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-brand-950">Deliver to</h2>
          {order.shippingAddress ? (
            <div className="mt-3 space-y-1 text-sm text-brand-900/80">
              <p className="font-medium text-brand-950">
                {order.shippingAddress.recipientName}
              </p>
              <p>{order.shippingAddress.line1}</p>
              {order.shippingAddress.line2 ? <p>{order.shippingAddress.line2}</p> : null}
              <p>{order.shippingAddress.city}</p>
              <p className="pt-1 text-brand-600">{order.shippingAddress.phone}</p>
            </div>
          ) : (
            <p className="mt-3 text-sm text-brand-900/60">No address provided.</p>
          )}

          <div className="mt-4">
            <AdvanceDeliveryButton orderId={order.id} status={order.status} />
          </div>
        </section>
      </div>

      <section className="mt-6 rounded-2xl border border-brand-100 bg-surface p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-brand-950">History</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {order.events.map((event) => (
            <li key={event.id} className="flex items-center gap-3">
              <span className="w-32 shrink-0 text-xs text-brand-900/50">
                {formatDateTime(event.createdAt)}
              </span>
              <span className="font-medium text-brand-900">{event.type}</span>
              {event.newState ? (
                <StatusBadge label={event.newState} tone={autoTone(event.newState)} />
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
