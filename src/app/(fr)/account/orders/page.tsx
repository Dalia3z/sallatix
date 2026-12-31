import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/authorize";
import { listBuyerOrders } from "@/lib/commerce/order-queries";
import { formatMinorUnits } from "@/lib/domain/money";
import { formatDateTime } from "@/app/(fr)/admin/_components/ui";
import { OrderStateBadge } from "@/components/order-status";
import { getT, localePath, type Locale } from "@/lib/i18n";

export default async function BuyerOrdersPage({ locale = "fr" }: { locale?: Locale } = {}) {
  const t = getT(locale);
  const ctx = await getAuthContext();
  if (!ctx) redirect(localePath(locale, "/login"));

  const result = await listBuyerOrders(ctx.userId);
  const orders = result.ok ? result.data : [];

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-sand-200 pb-4">
        <h1 className="font-display text-title font-semibold tracking-tight text-ink">
          {t.account.myOrders}
        </h1>
        {result.ok && orders.length > 0 ? (
          <span className="text-meta text-sand-600">
            {t.account.orderCount(orders.length)}
          </span>
        ) : null}
      </div>

      <div className="mt-6">
        {!result.ok ? (
          <div className="rounded-md border border-sand-200 bg-surface p-6 text-center text-body text-sand-700">
            {t.account.ordersUnavailable}
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-md border border-sand-200 bg-surface px-6 py-12 text-center">
            <p className="text-body text-sand-700">{t.account.noOrders}</p>
            <Link
              href={localePath(locale, "/products")}
              className="mt-5 inline-flex h-11 items-center rounded-sm border border-sand-300 px-5 text-body font-medium text-ink transition-colors duration-150 hover:border-brand-600 hover:text-brand-700"
            >
              {t.account.viewProducts}
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-md border border-sand-200 bg-surface">
            <table className="w-full text-body">
              <thead>
                <tr className="border-b border-sand-200 text-meta uppercase tracking-[0.12em] text-sand-600">
                  <th className="px-4 py-3 text-start font-medium">{t.account.reference}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.account.items}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.account.total}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.account.status}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.account.placed}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-200">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 align-top">
                      <Link
                        href={`${localePath(locale, "/account/orders")}/${o.id}`}
                        className="font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-600"
                      >
                        {o.reference}
                      </Link>
                    </td>
                    <td className="px-4 py-3 align-top text-sand-700">
                      {o.items.map((i) => `${i.quantity}× ${i.nameSnapshot}`).join(", ")}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 align-top font-medium tabular-nums text-ink">
                      {formatMinorUnits(o.totalMinor, o.currency)}
                    </td>
                    <td className="px-4 py-3 align-top">
                      <OrderStateBadge state={o.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 align-top text-sand-700">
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
