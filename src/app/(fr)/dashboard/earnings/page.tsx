import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/authorize";
import { getSellerMerchant } from "@/lib/auth/seller";
import { getSellerEarnings } from "@/lib/commerce/earnings";
import { formatMinorUnits } from "@/lib/domain/money";
import { StatCard } from "@/components/stat-card";
import { autoTone, formatDateTime, StatusBadge } from "@/app/(fr)/admin/_components/ui";

/** Payout wording for a COD settlement state. */
function payoutLabel(state: string | undefined): string {
  switch (state) {
    case "EXPECTED":
      return "Awaiting collection";
    case "COLLECTED_REPORTED":
      return "Collected";
    case "REMITTANCE_EXPECTED":
      return "Awaiting payout";
    case "REMITTED":
      return "Paid out";
    case "RECONCILED":
      return "Reconciled";
    case "DISCREPANCY":
      return "Discrepancy";
    default:
      return "Not recorded";
  }
}

export default async function SellerEarningsPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const merchant = await getSellerMerchant(ctx.userId);
  if (!merchant) redirect("/dashboard/onboarding");

  const result = await getSellerEarnings(merchant.id);

  if (!result.ok) {
    return (
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-brand-950">Earnings</h1>
        <div className="mt-6 rounded-xl border border-brand-100 bg-surface p-6 text-center text-sm text-brand-900/70">
          Could not load earnings. Please try again later.
        </div>
      </div>
    );
  }

  const e = result.data;

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-brand-950">Earnings</h1>
      <p className="mt-1 text-sm text-brand-900/70">
        Cash on delivery: the buyer pays the courier, and the amount is paid out to
        you once it is remitted. There is no commission - you keep the order total.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Earned"
          value={formatMinorUnits(e.earnedMinor, e.currency)}
          hint={`${e.deliveredOrders} delivered order${e.deliveredOrders === 1 ? "" : "s"}`}
        />
        <StatCard
          label="Collected"
          value={formatMinorUnits(e.collectedMinor, e.currency)}
          hint="Reported collected by the courier"
        />
        <StatCard
          label="Paid out"
          value={formatMinorUnits(e.remittedMinor, e.currency)}
          hint="Remitted to you"
        />
        <StatCard
          label="Awaiting payout"
          value={formatMinorUnits(e.awaitingPayoutMinor, e.currency)}
          hint="Earned minus paid out"
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="In progress"
          value={formatMinorUnits(e.inProgressMinor, e.currency)}
          hint={`${e.inProgressOrders} order${e.inProgressOrders === 1 ? "" : "s"} not delivered yet`}
        />
      </div>

      <div className="mt-8">
        <h2 className="text-base font-semibold text-brand-950">Delivered orders</h2>
        <p className="mt-1 text-sm text-brand-900/70">
          Every delivered order and where its cash stands.
        </p>

        <div className="mt-4">
          {e.rows.length === 0 ? (
            <div className="rounded-xl border border-brand-100 bg-surface p-6 text-center text-sm text-brand-900/70">
              No delivered orders yet. An order appears here once you mark it
              delivered.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-brand-100 bg-surface">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-brand-100 text-start text-brand-900/60">
                    <th className="px-4 py-2 text-start font-medium">Reference</th>
                    <th className="px-4 py-2 text-start font-medium">Delivered order</th>
                    <th className="px-4 py-2 text-start font-medium">Collected</th>
                    <th className="px-4 py-2 text-start font-medium">Paid out</th>
                    <th className="px-4 py-2 text-start font-medium">Payout</th>
                    <th className="px-4 py-2 text-start font-medium">Placed</th>
                  </tr>
                </thead>
                <tbody>
                  {e.rows.map((row) => (
                    <tr key={row.orderId} className="border-b border-brand-50">
                      <td className="px-4 py-2 align-top">
                        <Link
                          href={`/dashboard/orders/${row.orderId}`}
                          className="font-medium text-brand-600 hover:text-brand-700"
                        >
                          {row.reference}
                        </Link>
                      </td>
                      <td className="px-4 py-2 align-top text-brand-950">
                        {formatMinorUnits(row.totalMinor, e.currency)}
                      </td>
                      <td className="px-4 py-2 align-top text-brand-900/80">
                        {row.settlement?.collectedAmountMinor == null
                          ? "—"
                          : formatMinorUnits(row.settlement.collectedAmountMinor, e.currency)}
                      </td>
                      <td className="px-4 py-2 align-top text-brand-900/80">
                        {row.settlement?.remittedAmountMinor == null
                          ? "—"
                          : formatMinorUnits(row.settlement.remittedAmountMinor, e.currency)}
                      </td>
                      <td className="px-4 py-2 align-top">
                        <StatusBadge
                          label={payoutLabel(row.settlement?.state)}
                          tone={autoTone(row.settlement?.state)}
                        />
                      </td>
                      <td className="px-4 py-2 align-top text-brand-900/70">
                        {formatDateTime(row.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
