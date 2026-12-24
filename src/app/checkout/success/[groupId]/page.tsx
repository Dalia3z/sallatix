import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getAuthContext } from "@/lib/auth/authorize";
import { formatMinorUnits } from "@/lib/domain/money";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function CheckoutSuccessPage({
  params,
}: {
  params: Promise<{ groupId: string }>;
}) {
  const { groupId } = await params;
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const group = await prisma.orderGroup.findFirst({
    where: { id: groupId, buyerId: ctx.userId },
    include: {
      orders: {
        include: {
          merchant: { select: { name: true } },
          items: true,
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!group) notFound();

  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <div className="text-center">
        <div className="text-4xl">🎉</div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-brand-950">
          {t.order.successTitle}
        </h1>
        <p className="mt-2 text-sm text-brand-900/70">
          {t.order.successBody}
        </p>
      </div>

      <div className="mt-8 space-y-4">
        {group.orders.map((order) => (
          <section
            key={order.id}
            className="rounded-2xl border border-brand-100 bg-surface p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-brand-950">
                {order.merchant.name}
              </h2>
              <span className="text-xs text-brand-900/50">{order.reference}</span>
            </div>
            <ul className="mt-3 space-y-1 text-sm text-brand-900/80">
              {order.items.map((item) => (
                <li key={item.id} className="flex justify-between">
                  <span>
                    {item.nameSnapshot} × {item.quantity}
                  </span>
                  <span>{formatMinorUnits(item.lineTotalMinor, item.currency)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-center justify-between border-t border-brand-100 pt-3 text-sm">
              <span className="text-brand-900/70">{t.order.total}</span>
              <span className="font-semibold text-brand-950">
                {formatMinorUnits(order.totalMinor, order.currency)}
              </span>
            </div>
          </section>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between rounded-2xl border border-brand-100 bg-surface p-5 shadow-sm">
        <span className="text-base text-brand-900/70">{t.cart.total}</span>
        <span className="text-xl font-bold text-brand-700">
          {formatMinorUnits(group.totalMinor, group.currency)}
        </span>
      </div>

      <div className="mt-8 text-center">
        <Link
          href="/account/orders"
          className="inline-block rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-700"
        >
          {t.header.orders}
        </Link>
        <Link
          href="/products"
          className="ml-3 inline-block rounded-lg border border-brand-200 px-5 py-2.5 text-sm font-medium text-brand-900 hover:bg-brand-50"
        >
          {t.cart.continueShopping}
        </Link>
      </div>
    </main>
  );
}
