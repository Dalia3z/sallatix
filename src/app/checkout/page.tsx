import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/authorize";
import { getCartWithItems } from "@/lib/cart/cart-queries";
import { resolveCartIdReadOnly } from "@/lib/cart/cart-service";
import { resolveUnitPriceMinor } from "@/lib/catalog/price";
import { formatMinorUnits } from "@/lib/domain/money";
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
  currency: string;
  lines: GroupLine[];
}

export default async function CheckoutPage() {
  // No account required: a guest checks out with an address and an email.
  // Signing in is offered, never demanded.
  const ctx = await getAuthContext();

  const cartId = await resolveCartIdReadOnly();
  const result = cartId ? await getCartWithItems(cartId) : null;
  const cart = result?.ok ? result.data : null;
  if (!cart || cart.items.length === 0) redirect("/cart");

  const groups: GroupSummary[] = [];
  const byMerchant = new Map<string, GroupSummary>();
  let grandTotal = 0;
  let currency = "MAD";

  for (const item of cart.items) {
    const unitPrice = resolveUnitPriceMinor(
      item.product,
      item.variant?.priceMinor ?? null,
    );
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
        lines: [],
      };
      byMerchant.set(item.product.merchant.id, group);
      groups.push(group);
    }
    group.itemCount += item.quantity;
    group.subtotal += lineTotal;
    group.lines.push({
      name: item.product.name,
      variantName: item.variant?.name ?? null,
      quantity: item.quantity,
      lineTotal,
    });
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
              {groups.length > 1 ? (
                <h2 className="text-sm font-semibold text-brand-950">
                  {group.merchantName}
                </h2>
              ) : (
                <span />
              )}
              <span className="text-sm text-brand-900/60">
                {group.itemCount} item{group.itemCount === 1 ? "" : "s"}
              </span>
            </div>
            <ul className="mt-3 space-y-1 text-sm text-brand-900/80">
              {group.lines.map((line, i) => (
                <li key={i} className="flex justify-between">
                  <span>
                    {line.name}
                    {line.variantName ? ` · ${line.variantName}` : ""} × {line.quantity}
                  </span>
                  <span>{formatMinorUnits(line.lineTotal, group.currency)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-center justify-between border-t border-brand-100 pt-3 text-sm">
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

      {!ctx ? (
        <p className="mt-6 rounded-xl border border-brand-100 bg-brand-50/60 p-4 text-sm text-brand-900/80">
          You can order without an account. Already have one?{" "}
          <Link href="/login?next=/checkout" className="font-medium text-brand-600 hover:text-brand-700">
            Sign in
          </Link>
          .
        </p>
      ) : null}

      <CheckoutForm signedIn={!!ctx} />
    </main>
  );
}
