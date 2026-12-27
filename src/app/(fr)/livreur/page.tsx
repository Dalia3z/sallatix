import Link from "next/link";
import { listDeliveryOrders } from "@/lib/commerce/order-queries";
import { formatMinorUnits } from "@/lib/domain/money";
import { StatCard } from "@/components/stat-card";
import { autoTone, formatDateTime, StatusBadge } from "@/app/(fr)/admin/_components/ui";

export const dynamic = "force-dynamic";

export default async function LivreurPage() {
  const result = await listDeliveryOrders();
  const orders = result.ok ? result.data : [];

  const active = orders.filter((o) =>
    ["SHIPMENT_REQUESTED", "SHIPPED", "IN_TRANSIT", "DELIVERY_ATTEMPTED"].includes(o.status),
  ).length;
  const ready = orders.filter((o) => o.status === "READY_FOR_PICKUP").length;

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-brand-950">Deliveries</h1>
      <p className="mt-1 text-sm text-brand-900/70">
        Pick up, carry, and deliver orders across Sallatix.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard label="Total deliveries" value={String(orders.length)} />
        <StatCard label="Ready for pickup" value={String(ready)} />
        <StatCard label="On the road" value={String(active)} />
      </div>

      <div className="mt-6">
        {!result.ok ? (
          <div className="rounded-xl border border-brand-100 bg-surface p-6 text-center text-sm text-brand-900/70">
            Could not load deliveries. Please try again later.
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-xl border border-brand-100 bg-surface p-10 text-center text-sm text-brand-900/70">
            No deliveries yet. New orders that are ready for pickup will appear here.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-brand-100 bg-surface">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-brand-100 text-start text-brand-900/60">
                  <th className="px-4 py-2 text-start font-medium">Reference</th>
                  <th className="px-4 py-2 text-start font-medium">Items</th>
                  <th className="px-4 py-2 text-start font-medium">Deliver to</th>
                  <th className="px-4 py-2 text-start font-medium">Total</th>
                  <th className="px-4 py-2 text-start font-medium">Status</th>
                  <th className="px-4 py-2 text-start font-medium">Placed</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-b border-brand-50">
                    <td className="px-4 py-2 align-top">
                      <Link
                        href={`/livreur/orders/${o.id}`}
                        className="font-medium text-brand-600 hover:text-brand-700"
                      >
                        {o.reference}
                      </Link>
                    </td>
                    <td className="px-4 py-2 align-top text-brand-900/80">
                      {o.items.map((i) => `${i.quantity}× ${i.nameSnapshot}`).join(", ")}
                    </td>
                    <td className="px-4 py-2 align-top text-brand-900/80">
                      {o.shippingAddress
                        ? `${o.shippingAddress.recipientName}, ${o.shippingAddress.city}`
                        : "—"}
                    </td>
                    <td className="px-4 py-2 align-top text-brand-950">
                      {formatMinorUnits(o.totalMinor, o.currency)}
                    </td>
                    <td className="px-4 py-2 align-top">
                      <StatusBadge label={o.status} tone={autoTone(o.status)} />
                    </td>
                    <td className="px-4 py-2 align-top text-brand-900/70">
                      {formatDateTime(o.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
