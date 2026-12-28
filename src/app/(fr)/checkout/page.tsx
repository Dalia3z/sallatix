import { Link } from "@/components/locale-link";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/authorize";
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
import { CheckoutForm } from "./checkout-form";

export const dynamic = "force-dynamic";

interface GroupLine {
  name: string;
  variantName: string | null;
  quantity: number;
  lineTotal: number;
}

interface GroupSummary {
  merchantId: string;
  merchantName: string;
  itemCount: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  currency: string;
  lines: GroupLine[];
}

export default async function CheckoutPage({ locale = "fr" }: { locale?: Locale } = {}) {
  const t = getT(locale);
  // No account required: a guest checks out with an address and an email.
  // Signing in is offered, never demanded.
  const ctx = await getAuthContext();

  const cartId = await resolveCartIdReadOnly();
  const result = cartId ? await getCartWithItems(cartId) : null;
  const cart = result?.ok ? result.data : null;
  if (!cart || cart.items.length === 0) redirect(locale === "ar" ? "/ar/cart" : "/cart");

  const delivery = getDeliveryConfig();
  const groups: GroupSummary[] = [];
  const byMerchant = new Map<string, GroupSummary>();
  let grandSubtotal = 0;
  let currency = "MAD";

  for (const item of cart.items) {
    const unitPrice = resolveUnitPriceMinor(
      item.product,
      item.variant?.priceMinor ?? null,
    );
    const lineTotal = unitPrice * item.quantity;
    currency = item.product.currency;
    grandSubtotal += lineTotal;

    let group = byMerchant.get(item.product.merchant.id);
    if (!group) {
      group = {
        merchantId: item.product.merchant.id,
        merchantName: item.product.merchant.name,
        itemCount: 0,
        subtotal: 0,
        deliveryFee: 0,
        total: 0,
        currency,
        lines: [],
      };
      byMerchant.set(item.product.merchant.id, group);
      groups.push(group);
    }
    group.itemCount += item.quantity;
    group.subtotal += lineTotal;
    group.lines.push({
      name: localizedProductName(locale, item.product),
      variantName: item.variant?.name ?? null,
      quantity: item.quantity,
      lineTotal,
    });
  }

  for (const group of groups) {
    const totals = resolveOrderTotals(group.subtotal, delivery);
    group.deliveryFee = totals.deliveryFeeMinor;
    group.total = totals.totalMinor;
  }
  const grandTotal = groups.reduce((sum, g) => sum + g.total, 0);
  const untilFree = amountUntilFreeDeliveryMinor(grandSubtotal, delivery);

  const summaryCard = (
    <div className="space-y-4">
      {groups.map((group) => (
        <section
          key={group.merchantId}
          className="rounded-md border border-sand-200 bg-surface p-5"
        >
          <div className="flex items-center justify-between">
            {groups.length > 1 ? (
              <h2 className="text-body font-semibold text-ink">
                {group.merchantName}
              </h2>
            ) : (
              <span className="text-body font-semibold text-ink">{t.checkout.title}</span>
            )}
            <span className="text-meta text-sand-600">
              {t.checkout.itemsCount(group.itemCount)}
            </span>
          </div>
          <ul className="mt-3 space-y-1.5 text-body text-sand-700">
            {group.lines.map((line, i) => (
              <li key={i} className="flex justify-between gap-4">
                <span>
                  {line.name}
                  {line.variantName ? ` · ${line.variantName}` : ""} × {line.quantity}
                </span>
                <span className="shrink-0 tabular-nums">
                  {formatMoney(line.lineTotal, group.currency, locale)}
                </span>
              </li>
            ))}
          </ul>
          {groups.length > 1 || group.deliveryFee > 0 ? (
            <div className="mt-3 space-y-1.5 border-t border-sand-200 pt-3 text-body">
              <div className="flex items-center justify-between">
                <span className="text-sand-600">{t.cart.subtotal}</span>
                <span className="tabular-nums text-ink">
                  {formatMoney(group.subtotal, group.currency, locale)}
                </span>
              </div>
              {group.deliveryFee > 0 ? (
                <div className="flex items-center justify-between">
                  <span className="text-sand-600">{t.cart.delivery}</span>
                  <span className="tabular-nums text-ink">
                    {formatMoney(group.deliveryFee, group.currency, locale)}
                  </span>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>
      ))}

      <div className="rounded-md border border-sand-200 bg-surface p-5">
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
      </div>
    </div>
  );

  return (
    <main className="mx-auto max-w-[1100px] px-4 py-8 md:px-6 md:py-12">
      <h1 className="border-b border-sand-200 pb-4 font-display text-title font-semibold tracking-tight text-ink">{t.checkout.title}</h1>

      <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="space-y-4 lg:order-1 lg:col-span-7">
          {!ctx ? (
            <p className="rounded-md border border-sand-200 bg-brand-50 px-4 py-3 text-body text-ink">
              {t.checkout.signInPrompt}{" "}
              <Link href="/login?next=/checkout" className="font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-600">
                {t.checkout.signIn}
              </Link>
              .
            </p>
          ) : null}

          {/* On a phone the summary is rendered by the form itself, directly
              above the button that commits the order. From lg it moves to the
              sticky right column. */}
          <CheckoutForm signedIn={!!ctx} summary={summaryCard} />
        </div>

        <div className="hidden lg:order-2 lg:col-span-5 lg:block">
          <div className="lg:sticky lg:top-24">{summaryCard}</div>
        </div>
      </div>
    </main>
  );
}
