import Link from "next/link";
import { getCartWithItems } from "@/lib/cart/cart-queries";
import { resolveCartIdReadOnly } from "@/lib/cart/cart-service";
import { resolveUnitPriceMinor } from "@/lib/catalog/price";
import {
  amountUntilFreeDeliveryMinor,
  deliveryIsCharged,
  getDeliveryConfig,
  resolveOrderTotals,
} from "@/lib/commerce/delivery";
import { formatMinorUnits } from "@/lib/domain/money";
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

export default async function CartPage() {
  const cartId = await resolveCartIdReadOnly();
  const result = cartId ? await getCartWithItems(cartId) : null;
  const cart = result?.ok ? result.data : null;

  if (!cart || cart.items.length === 0) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-brand-950">
          Your cart is empty
        </h1>
        <p className="mt-2 text-sm text-brand-900/70">
          Browse products and add what you love.
        </p>
        <Link
          href="/products"
          className="mt-6 inline-block rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-700"
        >
          Start shopping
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
      name: item.product.name,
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

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-brand-950">
          Your cart
        </h1>
        <ClearCartButton />
      </div>

      <div className="mt-6 space-y-6">
        {groups.map((group) => (
          <section
            key={group.merchantId}
            className="rounded-2xl border border-brand-100 bg-surface shadow-sm"
          >
            {groups.length > 1 ? (
              <header className="border-b border-brand-100 px-4 py-3">
                <h2 className="text-sm font-semibold text-brand-950">
                  {group.merchantName}
                </h2>
              </header>
            ) : null}
            <ul className="divide-y divide-brand-100">
              {group.lines.map((line) => (
                <li
                  key={line.itemId}
                  className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-brand-950">
                      {line.name}
                    </p>
                    {line.variantName ? (
                      <p className="mt-0.5 text-xs text-brand-900/60">
                        Option: {line.variantName}
                      </p>
                    ) : null}
                    <p className="mt-1 text-xs text-brand-900/50">
                      {formatMinorUnits(line.unitPrice, line.currency)} each
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <CartItemControls itemId={line.itemId} quantity={line.quantity} />
                    <p className="w-24 text-right text-sm font-semibold text-brand-950">
                      {formatMinorUnits(line.lineTotal, line.currency)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <footer className="space-y-1 border-t border-brand-100 px-4 py-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-brand-900/70">Subtotal</span>
                <span className="text-sm text-brand-950">
                  {formatMinorUnits(group.subtotal, group.lines[0]!.currency)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-brand-900/70">Delivery</span>
                <span className="text-sm text-brand-950">
                  {group.deliveryFee === 0
                    ? "Included"
                    : formatMinorUnits(group.deliveryFee, group.lines[0]!.currency)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-brand-950">Total</span>
                <span className="text-sm font-bold text-brand-950">
                  {formatMinorUnits(group.total, group.lines[0]!.currency)}
                </span>
              </div>
            </footer>
          </section>
        ))}
      </div>

      <div className="mt-6 rounded-2xl border border-brand-100 bg-surface p-5 shadow-sm">
        <div className="flex items-center justify-between text-base">
          <span className="text-brand-900/70">Total (cash on delivery)</span>
          <span className="text-xl font-bold text-brand-700">
            {formatMinorUnits(grandTotal, currency)}
          </span>
        </div>
        {deliveryIsCharged(delivery) ? (
          <p className="mt-1 text-right text-xs text-brand-900/60">
            {formatMinorUnits(grandSubtotal, currency)} of items +{" "}
            {formatMinorUnits(grandTotal - grandSubtotal, currency)} delivery
          </p>
        ) : null}
        {untilFree != null ? (
          <p className="mt-2 rounded-lg bg-brand-50 px-3 py-2 text-center text-xs font-medium text-brand-700">
            Add {formatMinorUnits(untilFree, currency)} more for free delivery.
          </p>
        ) : null}
        <Link
          href="/checkout"
          className="mt-4 block w-full rounded-lg bg-brand-600 px-4 py-3 text-center text-sm font-medium text-white hover:bg-brand-700"
        >
          Proceed to checkout
        </Link>
        <p className="mt-2 text-center text-xs text-brand-900/60">
          You will pay when your order is delivered.{" "}
          <Link href="/delivery" className="font-medium text-brand-600 hover:text-brand-700">
            Delivery and returns
          </Link>
        </p>
      </div>
    </main>
  );
}
