import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/authorize";
import { getCartWithItems } from "@/lib/cart/cart-queries";
import { resolveCartIdReadOnly } from "@/lib/cart/cart-service";
import { formatMinorUnits } from "@/lib/domain/money";
import { CheckoutForm } from "./checkout-form";

export const dynamic = "force-dynamic";

interface GroupSummary {
  merchantId: string;
  merchantName: string;
  itemCount: number;
  subtotal: number;
  currency: string;
}

export default async function CheckoutPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/register?role=buyer&next=/checkout");

  const cartId = await resolveCartIdReadOnly();
  const result = cartId ? await getCartWithItems(cartId) : null;
  const cart = result?.ok ? result.data : null;
  if (!cart || cart.items.length === 0) redirect("/cart");

  const groups: GroupSummary[] = [];
  const byMerchant = new Map<string, GroupSummary>();
  let grandTotal = 0;
  let currency = "MAD";

  for (const item of cart.items) {
    const unitPrice = item.variant
      ? item.variant.priceMinor
      : item.product.salePriceMinor &&
          item.product.salePriceMinor < item.product.priceMinor
        ? item.product.salePriceMinor
        : item.product.priceMinor;
    const lineTotal = unitPrice * item.quantity;
    currency = item.product.currency;
    grandTotal += lineTotal;

    let group = byMerchant.get(item.product.merchant.id);
    if (!group) {
      group = {
        merchantId: item.product.merchant.id,
        merchantName: item.product.merchant.name,
        itemCount: 0,
        subtotal: 0,
        currency,
      };
      byMerchant.set(item.product.merchant.id, group);
      groups.push(group);
    }
    group.itemCount += item.quantity;
    group.subtotal += lineTotal;
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-bold tracking-tight text-brand-950">Checkout</h1>

      <div className="mt-6 space-y-4">
        {groups.map((group) => (
          <section
            key={group.merchantId}
            className="rounded-2xl border border-brand-100 bg-surface p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-brand-950">
                {group.merchantName}
              </h2>
              <span className="text-sm text-brand-900/60">
                {group.itemCount} item{group.itemCount === 1 ? "" : "s"}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between text-sm">
              <span className="text-brand-900/70">Subtotal</span>
              <span className="font-semibold text-brand-950">
                {formatMinorUnits(group.subtotal, group.currency)}
              </span>
            </div>
          </section>
        ))}

        <div className="flex items-center justify-between rounded-2xl border border-brand-100 bg-surface p-5 shadow-sm">
          <span className="text-base text-brand-900/70">Total (cash on delivery)</span>
          <span className="text-xl font-bold text-brand-700">
            {formatMinorUnits(grandTotal, currency)}
          </span>
        </div>
      </div>

      <CheckoutForm />
    </main>
  );
}
