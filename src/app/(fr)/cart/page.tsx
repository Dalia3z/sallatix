import { Link } from "@/components/locale-link";
import { getCartWithItems } from "@/lib/cart/cart-queries";
import { resolveCartIdReadOnly } from "@/lib/cart/cart-service";
import { resolveUnitPriceMinor } from "@/lib/catalog/price";
import {
  amountUntilFreeDeliveryMinor,
  getDeliveryConfig,
  resolveOrderTotals,
} from "@/lib/commerce/delivery";
import { formatMoney } from "@/lib/domain/money";
import { localizedProductName } from "@/lib/i18n/catalog-ar";
import { getT, type Locale } from "@/lib/i18n";
import { RecentlyViewed } from "@/components/recently-viewed";
import { CartItemControls, ClearCartButton } from "./cart-controls";

export const dynamic = "force-dynamic";

interface CartLine {
  itemId: string;
  name: string;
  variantName: string | null;
  unitPrice: number;
  currency: string;
  quantity: number;
  lineTotal: number;
}

interface SellerGroup {
  merchantId: string;
  merchantName: string;
  lines: CartLine[];
  subtotal: number;
  deliveryFee: number;
  total: number;
}

/**
 * Shown when one cart holds both kinds of product.
 *
 * It lives here, next to the rule that decides it, the way delivery.ts owns
 * its own copy: the sentence and the condition can never drift apart. It does
 * not name the suppliers, because a buyer deals with Sallatix, not with them.
 */
const TWO_PARCELS_NOTICE: Record<Locale, string> = {
  fr: "Votre commande arrivera en deux colis séparés, chacun payé à sa livraison.",
  ar: "سيصل طلبك في طردين منفصلين، ويُدفع ثمن كل واحد عند تسليمه.",
};

export default async function CartPage({ locale = "fr" }: { locale?: Locale } = {}) {
  const t = getT(locale);
  const cartId = await resolveCartIdReadOnly();
  const result = cartId ? await getCartWithItems(cartId) : null;
  const cart = result?.ok ? result.data : null;

  if (!cart || cart.items.length === 0) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center md:py-24">
        <h1 className="font-display text-title font-semibold tracking-tight text-ink">
          {t.cart.empty}
        </h1>
        <p className="mt-2 text-body text-sand-700">
          {t.cart.emptyBody}
        </p>
        <Link
          href="/products"
          className="mt-6 inline-flex h-12 items-center rounded-sm bg-clay-600 px-6 text-body font-semibold text-white shadow-card transition-[background-color,transform] duration-150 ease-out-quad hover:bg-clay-700 active:translate-y-px"
        >
          {t.cart.startShopping}
        </Link>
      </main>
    );
  }

  // Group items by seller and compute per-seller + grand totals through the
  // one delivery rule, so the number here is the number the order will charge.
  const delivery = getDeliveryConfig();
  const groups: SellerGroup[] = [];
  const byMerchant = new Map<string, SellerGroup>();
  for (const item of cart.items) {
    const unitPrice = resolveUnitPriceMinor(
      item.product,
      item.variant?.priceMinor ?? null,
    );
    const lineTotal = unitPrice * item.quantity;
    const merchantId = item.product.merchant.id;

    let group = byMerchant.get(merchantId);
    if (!group) {
      group = {
        merchantId,
        merchantName: item.product.merchant.name,
        lines: [],
        subtotal: 0,
        deliveryFee: 0,
        total: 0,
      };
      byMerchant.set(merchantId, group);
      groups.push(group);
    }
    group.lines.push({
      itemId: item.id,
      name: localizedProductName(locale, item.product),
      variantName: item.variant?.name ?? null,
      unitPrice,
      currency: item.product.currency,
      quantity: item.quantity,
      lineTotal,
    });
    group.subtotal += lineTotal;
  }
  for (const group of groups) {
    const totals = resolveOrderTotals(group.subtotal, delivery);
    group.deliveryFee = totals.deliveryFeeMinor;
    group.total = totals.totalMinor;
  }
  const grandTotal = groups.reduce((sum, g) => sum + g.total, 0);
  const grandSubtotal = groups.reduce((sum, g) => sum + g.subtotal, 0);
  const currency = groups[0]!.lines[0]!.currency;
  const untilFree = amountUntilFreeDeliveryMinor(grandSubtotal, delivery);

  // The same rule checkout uses (orderGroupKey in checkout-service): a line is
  // a HeroDrop product when it carries a HeroDrop SKU, and a warehouse product
  // otherwise. A cart with both becomes two orders, two parcels and two cash
  // payments, so the buyer is told here, before the total, instead of finding
  // out at the door. One supplier only, and the line stays away.
  const shipsInTwoParcels =
    cart.items.some((item) => Boolean(item.product.herodropSku)) &&
    cart.items.some((item) => !item.product.herodropSku);

  return (
    <main className="mx-auto max-w-[1100px] px-4 py-8 md:px-6 md:py-12">
      <div className="flex items-baseline justify-between gap-4 border-b border-sand-200 pb-4">
        <h1 className="font-display text-title font-semibold tracking-tight text-ink">
          {t.cart.title}
        </h1>
        <ClearCartButton />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="space-y-4 lg:col-span-7">
        {groups.map((group) => (
          <section
            key={group.merchantId}
            className="overflow-hidden rounded-md border border-sand-200 bg-surface"
          >
            {groups.length > 1 ? (
              <header className="border-b border-sand-200 px-4 py-3">
                <h2 className="text-body font-semibold text-ink">
                  {group.merchantName}
                </h2>
              </header>
            ) : null}
            <ul className="divide-y divide-sand-200">
              {group.lines.map((line) => (
                <li
                  key={line.itemId}
                  className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-body font-medium text-ink">
                      {line.name}
                    </p>
                    {line.variantName ? (
                      <p className="mt-0.5 text-meta text-sand-600">
                        {t.cart.option} : {line.variantName}
                      </p>
                    ) : null}
                    <p className="mt-1 text-meta text-sand-600">
                      {t.cart.each(formatMoney(line.unitPrice, line.currency, locale))}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <CartItemControls itemId={line.itemId} quantity={line.quantity} />
                    <p className="ml-auto shrink-0 whitespace-nowrap text-right text-body font-semibold tabular-nums text-ink">
                      {formatMoney(line.lineTotal, line.currency, locale)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            {/*
              The order panel below owns the total, and prints it once above the
              button. This footer only explains how that number is built, so it
              shows a subtotal row when there is more than one seller to add up,
              and a delivery row when delivery is charged. With one seller and
              free delivery there is nothing to explain, and the footer is gone.
            */}
            {groups.length > 1 || group.deliveryFee > 0 ? (
              <footer className="space-y-1.5 border-t border-sand-200 px-4 py-3">
                <div className="flex items-center justify-between">
                  <span className="text-body text-sand-600">{t.cart.subtotal}</span>
                  <span className="text-body tabular-nums text-ink">
                    {formatMoney(group.subtotal, group.lines[0]!.currency, locale)}
                  </span>
                </div>
                {group.deliveryFee > 0 ? (
                  <div className="flex items-center justify-between">
                    <span className="text-body text-sand-600">{t.cart.delivery}</span>
                    <span className="text-body tabular-nums text-ink">
                      {formatMoney(group.deliveryFee, group.lines[0]!.currency, locale)}
                    </span>
                  </div>
                ) : null}
              </footer>
            ) : null}
          </section>
        ))}
        </div>

        <aside className="lg:col-span-5">
      <div className="rounded-md border border-sand-200 bg-surface p-5 lg:sticky lg:top-24">
        {shipsInTwoParcels ? (
          <p className="mb-3 rounded-sm bg-brand-50 px-3 py-2 text-center text-meta font-medium text-brand-700">
            {TWO_PARCELS_NOTICE[locale]}
          </p>
        ) : null}
        <div className="flex items-baseline justify-between gap-4">
          <span className="text-body text-sand-600">{t.cart.totalCod}</span>
          <span className="font-display text-title font-semibold tracking-tight text-clay-600">
            {formatMoney(grandTotal, currency, locale)}
          </span>
        </div>
        {untilFree != null ? (
          <p className="mt-3 rounded-sm bg-brand-50 px-3 py-2 text-center text-meta font-medium text-brand-700">
            {t.cart.addMoreForFree(formatMoney(untilFree, currency, locale))}
          </p>
        ) : null}
        <Link
          href="/checkout"
          className="mt-4 flex h-12 w-full items-center justify-center rounded-sm bg-clay-600 text-body font-semibold text-white shadow-card transition-[background-color,transform] duration-150 ease-out-quad hover:bg-clay-700 active:translate-y-px"
        >
          {t.cart.checkout}
        </Link>
        <p className="mt-3 text-center text-meta text-sand-600">
          {t.cart.payOnDelivery}{" "}
          <Link href="/delivery" className="font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-600">
            {t.product.deliveryAndReturns}
          </Link>
        </p>
      </div>
        </aside>
      </div>
      <RecentlyViewed locale={locale} />
    </main>
  );
}
