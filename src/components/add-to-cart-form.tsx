"use client";

import { useActionState } from "react";
import { formatMoney } from "@/lib/domain/money";
import { IconCheck } from "@/components/icons";
import { Spinner } from "@/components/spinner";
import { addToCartAction } from "@/lib/cart/cart-actions";
import { useLocale, useT } from "@/components/locale-provider";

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
  const t = useT();
  const locale = useLocale();
  const soldOut = available === 0;
  const [state, formAction, pending] = useActionState(addToCartAction, {});

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="productId" value={productId} />

      {variants && variants.length > 0 ? (
        <div>
          <span className="block text-meta font-semibold uppercase tracking-[0.12em] text-sand-600">{t.product.option}</span>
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
                <span className="block rounded-sm border border-sand-300 px-3 py-2 text-body text-sand-700 transition-colors duration-150 peer-checked:border-brand-600 peer-checked:bg-brand-50 peer-checked:text-ink">
                  {v.name}
                  {" · "}
                  {formatMoney(v.priceMinor, currency, locale)}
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
          className="h-12 w-20 rounded-sm border border-sand-300 bg-surface px-3 text-body tabular-nums text-ink outline-none transition-colors duration-150 focus:border-brand-600"
        />
        <button
          type="submit"
          disabled={pending || soldOut}
          className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-sm border border-ink/15 px-4 text-body font-medium text-ink transition-[background-color,border-color,transform] duration-150 ease-out-quad hover:border-ink/30 hover:bg-sand-100 active:scale-[0.985] active:border-ink/40 active:bg-sand-200 active:duration-0 disabled:opacity-60"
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
        <p role="alert" className="text-body text-red-600">
          {state.error}
        </p>
      ) : null}
      {state.ok ? (
        <p className="inline-flex items-center gap-1.5 text-body font-medium text-brand-700"><IconCheck className="h-4 w-4" />{t.product.added}</p>
      ) : null}
    </form>
  );
}
