import type { Metadata } from "next";
import { Link } from "@/components/locale-link";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/domain/money";
import { verifyOrderLinkToken } from "@/lib/order-link";
import { formatDateTime } from "@/app/(fr)/admin/_components/ui";
import { OrderStateBadge } from "@/components/order-status";
import { PurchaseEvent } from "@/components/purchase-event";
import { IconCheck } from "@/components/icons";
import { getT, type Locale } from "@/lib/i18n";
import { localizedProductName } from "@/lib/i18n/catalog-ar";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Votre commande",
  robots: { index: false, follow: false },
};

/**
 * The name a buyer reads for a line item.
 *
 * The order stores the name as it was at checkout, which is the French one: the
 * catalogue's names live in French in the database. On an Arabic page the
 * translation table is asked first, by slug, and the stored name is the fallback
 * for a product that has since left the catalogue.
 */
function lineName(
  locale: Locale,
  item: { nameSnapshot: string; product?: { slug: string; name: string } | null },
): string {
  if (locale !== "ar") return item.nameSnapshot;
  if (!item.product) return item.nameSnapshot;
  return localizedProductName(locale, item.product);
}

function Unavailable({ locale = "fr" }: { locale?: Locale }) {
  const t = getT(locale);
  return (
    <main className="mx-auto max-w-[460px] px-4 py-16 text-center">
      <h1 className="font-display text-title font-semibold tracking-tight text-ink">{t.order.invalidTitle}</h1>
      <p className="mt-2 text-body text-sand-700">
        {t.order.invalidBody}
      </p>
      <Link href="/contact" className="mt-6 inline-flex h-11 items-center rounded-sm border border-sand-300 px-5 text-body font-medium text-ink transition-colors duration-150 hover:border-brand-600 hover:text-brand-700">
        {t.order.contactUs}
      </Link>
    </main>
  );
}

/**
 * Public order page, reached through a signed link (see lib/order-link).
 *
 * Guests have no account to sign in to, so this is how they check their order:
 * the link they were given, and nothing else. Registered buyers can use their
 * account area, which needs no link.
 */
export default async function OrderLinkPage({
  params,
  searchParams,
  locale = "fr",
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ confirmation?: string }>;
  /** Set by the Arabic route, which renders this same page in Arabic. */
  locale?: Locale;
}) {
  const t = getT(locale);
  const { token } = await params;
  const sp = await searchParams;
  // Reached straight after checkout, so it opens with the confirmation. The
  // same page without the flag is the tracking page from the e-mail.
  const confirmation = sp.confirmation === "1";
  const target = verifyOrderLinkToken(token);
  if (!target) return <Unavailable locale={locale} />;

  if (target.kind === "group") {
    const group = await prisma.orderGroup.findUnique({
      where: { id: target.id },
      include: {
        shippingAddress: true,
        orders: {
          include: {
            merchant: { select: { name: true } },
            // Which supplier ships this order: one checkout can produce one
            // order per supplier, and this is the page a guest buyer lands on.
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
    if (!group) return <Unavailable locale={locale} />;

    return (
      <main className="mx-auto max-w-[680px] px-4 py-10 md:py-14">
      {/* The order is placed and this browser is holding the confirmation: the
          one moment Analytics can be told about the sale. */}
      {confirmation ? (
        <PurchaseEvent references={group.orders.map((order) => order.reference)} />
      ) : null}
      {confirmation ? (
        <div className="mb-6 rounded-md border border-brand-200 bg-brand-50 p-5 text-center">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-brand-200 bg-surface text-brand-700">
            <IconCheck className="h-5 w-5" />
          </span>
          <p className="mt-3 font-display text-lead font-semibold text-ink">
            {t.order.successTitle}
          </p>
          <p className="mx-auto mt-1 max-w-[52ch] text-body text-sand-700">
            {t.order.successBody}
          </p>
        </div>
      ) : null}
              <h1 className="border-b border-sand-200 pb-4 font-display text-title font-semibold tracking-tight text-ink">{t.order.title}</h1>
        <p className="mt-2 text-body text-sand-700">
          {t.order.placed(formatDateTime(group.createdAt))} {t.order.keepLink}
        </p>

        <div className="mt-6 space-y-4">
          {group.orders.map((order) => (
            <section
              key={order.id}
              className="rounded-md border border-sand-200 bg-surface p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-body font-semibold text-ink">
                  {order.merchant.name} · {order.reference}
                </h2>
                <OrderStateBadge state={order.status} />
              </div>
              <p className="mt-1 text-meta text-sand-600">
                {order.items.some((item) => item.product?.herodropSku)
                  ? t.order.shippedByHerodrop
                  : t.order.shippedByWarehouse}
              </p>
              <ul className="mt-3 space-y-1.5 text-body text-sand-700">
                {order.items.map((item) => (
                  <li key={item.id} className="flex justify-between">
                    <span>
                      {lineName(locale, item)} × {item.quantity}
                    </span>
                    <span>{formatMoney(item.lineTotalMinor, item.currency, locale)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex justify-between border-t border-sand-200 pt-3 text-body font-semibold text-ink">
                <span>{t.order.total}</span>
                <span>{formatMoney(order.totalMinor, order.currency, locale)}</span>
              </div>
            </section>
          ))}
        </div>

        <div className="mt-6 rounded-md border border-sand-200 bg-surface p-5">
          <h2 className="text-body font-semibold text-ink">{t.order.deliveringTo}</h2>
          {group.shippingAddress ? (
            <div className="mt-2 space-y-0.5 text-body text-sand-700">
              <p className="font-medium text-ink">{group.shippingAddress.recipientName}</p>
              <p>
                {group.shippingAddress.line1}
                {group.shippingAddress.line2 ? `, ${group.shippingAddress.line2}` : ""}
              </p>
              <p>{group.shippingAddress.city}</p>
              <p>{group.shippingAddress.phone}</p>
            </div>
          ) : (
            <p className="mt-2 text-body text-sand-700">{t.order.noAddress}</p>
          )}
          <p className="mt-3 text-meta text-sand-600">
            {t.order.payCash}
          </p>
        </div>
      </main>
    );
  }

  const order = await prisma.order.findUnique({
    where: { id: target.id },
    include: {
      merchant: { select: { name: true } },
      items: true,
      shippingAddress: true,
    },
  });
  if (!order) return <Unavailable locale={locale} />;

  return (
    <main className="mx-auto max-w-[680px] px-4 py-10 md:py-14">
      {confirmation ? <PurchaseEvent references={[order.reference]} /> : null}
      <h1 className="border-b border-sand-200 pb-4 font-display text-title font-semibold tracking-tight text-ink">
        {t.order.title} {order.reference}
      </h1>
      <p className="mt-2 text-body text-sand-700">
        {t.order.placed(formatDateTime(order.createdAt))} {t.order.keepLink}
      </p>

      <section className="mt-6 rounded-md border border-sand-200 bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-body font-semibold text-ink">{order.merchant.name}</h2>
          <OrderStateBadge state={order.status} />
        </div>
        <ul className="mt-3 space-y-1.5 text-body text-sand-700">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between">
              <span>
                {lineName(locale, item)} × {item.quantity}
              </span>
              <span>{formatMoney(item.lineTotalMinor, item.currency, locale)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex justify-between border-t border-sand-200 pt-3 text-body font-semibold text-ink">
          <span>{t.order.total}</span>
          <span>{formatMoney(order.totalMinor, order.currency, locale)}</span>
        </div>
      </section>

      <div className="mt-6 rounded-md border border-sand-200 bg-surface p-5">
        <h2 className="text-body font-semibold text-ink">{t.order.deliveringTo}</h2>
        {order.shippingAddress ? (
          <div className="mt-2 space-y-0.5 text-body text-sand-700">
            <p className="font-medium text-ink">{order.shippingAddress.recipientName}</p>
            <p>
              {order.shippingAddress.line1}
              {order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ""}
            </p>
            <p>{order.shippingAddress.city}</p>
            <p>{order.shippingAddress.phone}</p>
          </div>
        ) : (
          <p className="mt-2 text-body text-sand-700">{t.order.noAddress}</p>
        )}
      </div>
    </main>
  );
}
