import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/authorize";
import { getSellerMerchant } from "@/lib/auth/seller";
import { listSellerOrders } from "@/lib/commerce/order-queries";
import { formatMinorUnits } from "@/lib/domain/money";
import { autoTone, formatDateTime, StatusBadge } from "@/app/(fr)/admin/_components/ui";

export default async function SellerOrdersPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");
  const merchant = await getSellerMerchant(ctx.userId);
  if (!merchant) redirect("/dashboard/onboarding");

  const result = await listSellerOrders(merchant.id);

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-brand-950">Orders</h1>

      <div className="mt-6">
        {!result.ok ? (
          <div className="rounded-xl border border-brand-100 bg-surface p-6 text-center text-sm text-brand-900/70">
            Could not load orders. Please try again later.
          </div>
        ) : result.data.length === 0 ? (
          <div className="rounded-xl border border-brand-100 bg-surface p-6 text-center text-sm text-brand-900/70">
            You have no orders yet.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-brand-100 bg-surface">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-brand-100 text-start text-brand-900/60">
                  <th className="px-4 py-2 text-start font-medium">Reference</th>
                  <th className="px-4 py-2 text-start font-medium">Items</th>
                  <th className="px-4 py-2 text-start font-medium">Total</th>
                  <th className="px-4 py-2 text-start font-medium">Status</th>
                  <th className="px-4 py-2 text-start font-medium">Placed</th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((o) => (
                  <tr key={o.id} className="border-b border-brand-50">
                    <td className="px-4 py-2 align-top">
                      <Link href={`/dashboard/orders/${o.id}`} className="font-medium text-brand-600 hover:text-brand-700">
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
