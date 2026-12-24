"use client";

import { useActionState } from "react";
import { formatMinorUnits } from "@/lib/domain/money";
import { Spinner } from "@/components/spinner";
import { addToCartAction } from "@/lib/cart/cart-actions";
import { t } from "@/lib/i18n";

export interface CartVariantOption {
  id: string;
  name: string;
  priceMinor: number;
  currency: string;
}

export function AddToCartForm({
  productId,
  variants,
  available,
  currency = "MAD",
}: {
  productId: string;
  variants?: CartVariantOption[];
  /** Units that can actually be bought; 0 when sold out, undefined when unknown. */
  available?: number;
  currency?: string;
}) {
  const soldOut = available === 0;
  const [state, formAction, pending] = useActionState(addToCartAction, {});

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="productId" value={productId} />

      {variants && variants.length > 0 ? (
        <div>
          <span className="block text-sm font-medium text-brand-900">{t.product.option}</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {variants.map((v, i) => (
              <label key={v.id} className="cursor-pointer">
                <input
                  type="radio"
                  name="variantId"
                  value={v.id}
                  defaultChecked={i === 0}
                  className="peer sr-only"
                />
                <span className="block rounded-lg border border-brand-200 px-3 py-1.5 text-sm text-brand-900/70 transition-colors peer-checked:border-brand-600 peer-checked:bg-brand-50 peer-checked:text-brand-900">
                  {v.name}
                  {" · "}
                  {formatMinorUnits(v.priceMinor, currency)}
                </span>
              </label>
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex items-center gap-2">
        <input
          name="quantity"
          type="number"
          min={1}
          max={available != null && available > 0 ? Math.min(100, available) : 100}
          defaultValue={1}
          aria-label={t.product.quantity}
          disabled={soldOut}
          className="w-20 rounded-lg border border-brand-200 bg-surface px-3 py-2 text-sm text-brand-950 outline-none focus:border-brand-500"
        />
        <button
          type="submit"
          disabled={pending || soldOut}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-brand-600 px-4 py-2 text-sm font-medium text-brand-600 transition-colors hover:bg-brand-50 disabled:opacity-60"
        >
          {pending ? (
            <>
              <Spinner />
              {t.product.adding}
            </>
          ) : soldOut ? (
            t.product.soldOut
          ) : (
            t.product.addToCart
          )}
        </button>
      </div>

      {state.error ? (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      ) : null}
      {state.ok ? (
        <p className="text-sm font-medium text-green-600">{t.product.added}</p>
      ) : null}
    </form>
  );
}
