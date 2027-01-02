import { Link } from "@/components/locale-link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getAuthContext } from "@/lib/auth/authorize";
import { localizedProductName } from "@/lib/i18n/catalog-ar";
import { formatMoney } from "@/lib/domain/money";
import { IconCheck } from "@/components/icons";
import { PurchaseEvent } from "@/components/purchase-event";
import { getT, type Locale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

/** The name a buyer reads for a line item: Arabic on an Arabic page. */
function lineName(
  locale: Locale,
  item: { nameSnapshot: string; product: { slug: string; name: string } | null },
): string {
  if (locale !== "ar") return item.nameSnapshot;
  if (!item.product) return item.nameSnapshot;
  return localizedProductName(locale, item.product);
}

export default async function CheckoutSuccessPage({
  locale = "fr",
  params,
}: {
  locale?: Locale;
  params: Promise<{ groupId: string }>;
}) {
  const t = getT(locale);
  const { groupId } = await params;
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const group = await prisma.orderGroup.findFirst({
    where: { id: groupId, buyerId: ctx.userId },
    include: {
      orders: {
        include: {
          merchant: { select: { name: true } },
          // The product is read for one thing: which supplier ships this order,
          // because a checkout can now produce one order per supplier.
          items: {
            include: {
              product: { select: { herodropSku: true, slug: true, name: true } },
            },
          },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!group) notFound();

  return (
    <main className="mx-auto max-w-[680px] px-4 py-12 md:py-16">
      {/* One purchase event per order, guarded on the server: a reload or a
          second visit to this page reports nothing. */}
      <PurchaseEvent references={group.orders.map((order) => order.reference)} />
      <div className="text-center">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-brand-200 bg-brand-50 text-brand-700">
          <IconCheck className="h-6 w-6" />
        </span>
        <h1 className="mt-5 font-display text-title font-semibold tracking-tight text-ink">
          {t.order.successTitle}
        </h1>
        <p className="mx-auto mt-2 max-w-[52ch] text-body text-sand-700">
          {t.order.successBody}
        </p>
      </div>

      <div className="mt-8 space-y-4">
        {group.orders.map((order) => (
          <section
            key={order.id}
            className="rounded-md border border-sand-200 bg-surface p-5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-body font-semibold text-ink">
                {order.merchant.name}
              </h2>
              <span className="text-meta tabular-nums text-sand-600">{order.reference}</span>
            </div>
            <p className="mt-1 text-meta text-sand-600">
              {order.items.some((item) => item.product?.herodropSku)
                ? t.order.shippedByHerodrop
                : t.order.shippedByWarehouse}
            </p>
            <ul className="mt-3 space-y-1.5 text-body text-sand-700">
              {order.items.map((item) => (
                <li key={item.id} className="flex justify-between gap-4">
                  <span>
                    {lineName(locale, item)} × {item.quantity}
                  </span>
                  <span className="shrink-0 tabular-nums">
                    {formatMoney(item.lineTotalMinor, item.currency, locale)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-center justify-between border-t border-sand-200 pt-3 text-body">
              <span className="text-sand-600">{t.order.total}</span>
              <span className="font-medium tabular-nums text-ink">
                {formatMoney(order.totalMinor, order.currency, locale)}
              </span>
            </div>
          </section>
        ))}
      </div>

      <div className="mt-4 flex items-baseline justify-between rounded-md border border-sand-200 bg-surface p-5">
        <span className="text-body text-sand-600">{t.cart.total}</span>
        <span className="font-display text-title font-semibold tabular-nums text-clay-600">
          {formatMoney(group.totalMinor, group.currency, locale)}
        </span>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/account/orders"
          className="inline-flex h-12 items-center rounded-sm bg-clay-600 px-6 text-body font-semibold text-white shadow-card transition-[background-color,transform] duration-150 ease-out-quad hover:bg-clay-700 active:translate-y-px"
        >
          {t.header.orders}
        </Link>
        <Link
          href="/products"
          className="inline-flex h-12 items-center rounded-sm border border-sand-300 px-6 text-body font-medium text-ink transition-colors duration-150 hover:border-brand-600 hover:text-brand-700"
        >
          {t.cart.continueShopping}
        </Link>
      </div>
    </main>
  );
}
