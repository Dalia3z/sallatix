import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/authorize";
import { listBuyerOrders } from "@/lib/commerce/order-queries";
import { formatMinorUnits } from "@/lib/domain/money";
import { autoTone, formatDateTime, StatusBadge } from "@/app/admin/_components/ui";
import { t } from "@/lib/i18n";

export default async function BuyerOrdersPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const result = await listBuyerOrders(ctx.userId);

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-brand-950">{t.header.orders}</h1>

      <div className="mt-6">
        {!result.ok ? (
          <div className="rounded-xl border border-brand-100 bg-surface p-6 text-center text-sm text-brand-900/75">
            {t.account.ordersUnavailable}
          </div>
        ) : result.data.length === 0 ? (
          <div className="rounded-xl border border-brand-100 bg-surface p-6 text-center text-sm text-brand-900/75">
            {t.account.noOrders}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-brand-100 bg-surface">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-brand-100 text-start text-brand-900/75">
                  <th className="px-4 py-2 text-start font-medium">{t.account.reference}</th>
                  <th className="px-4 py-2 text-start font-medium">{t.account.items}</th>
                  <th className="px-4 py-2 text-start font-medium">{t.cart.total}</th>
                  <th className="px-4 py-2 text-start font-medium">{t.account.status}</th>
                  <th className="px-4 py-2 text-start font-medium">{t.account.placed}</th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((o) => (
                  <tr key={o.id} className="border-b border-brand-50">
                    <td className="px-4 py-2 align-top">
                      <Link href={`/account/orders/${o.id}`} className="font-medium text-brand-600 hover:text-brand-700">
                        {o.reference}
                      </Link>
                    </td>
                    <td className="px-4 py-2 align-top text-brand-900/80">
                      {o.items.map((i) => `${i.quantity}× ${i.nameSnapshot}`).join(", ")}
                    </td>
                    <td className="px-4 py-2 align-top text-brand-950">
                      {formatMinorUnits(o.totalMinor, o.currency)}
                    </td>
                    <td className="px-4 py-2 align-top">
                      <StatusBadge label={o.status} tone={autoTone(o.status)} />
                    </td>
                    <td className="px-4 py-2 align-top text-brand-900/75">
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
