"use client";

import { useActionState, useState } from "react";
import { createOrderAction } from "@/lib/commerce/order-actions";
import { formatMoney } from "@/lib/domain/money";
import { useLocale, useT } from "@/components/locale-provider";
import { SubmitButton } from "@/components/submit-button";

const inputClass =
  "mt-1 block w-full rounded-lg border border-brand-200 bg-surface px-3 py-2 text-sm text-brand-950 outline-none transition-colors focus:border-brand-500";

export interface CheckoutVariant {
  id: string;
  name: string;
  priceMinor: number;
}

export function CheckoutForm({
  productId,
  currency,
  checkoutPath,
  basePriceMinor,
  variants = [],
}: {
  productId: string;
  currency: string;
  checkoutPath: string;
  basePriceMinor: number;
  variants?: CheckoutVariant[];
}) {
  const t = useT();
  const locale = useLocale();
  // A stable idempotency key for this form instance prevents duplicate orders
  // if the request is retried or the submit button is pressed twice.
  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `key-${Date.now()}-${Math.random().toString(36).slice(2)}`,
  );
  const [state, formAction] = useActionState(createOrderAction, {});

  // The price the buyer will actually pay: the chosen option's price when the
  // product has options, otherwise the product price. It is shown here, next to
  // the choice, instead of only on the page above, so the number follows the
  // selection. The server resolves the same price again and ignores this one.
  const [variantId, setVariantId] = useState<string>("");
  const [quantity, setQuantity] = useState<number>(1);

  const selected = variants.find((v) => v.id === variantId) ?? null;
  const unitPriceMinor = selected ? selected.priceMinor : basePriceMinor;
  const quantitySafe = Number.isInteger(quantity) && quantity > 0 ? quantity : 1;
  const totalMinor = unitPriceMinor * quantitySafe;

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="currency" value={currency} />
      <input type="hidden" name="next" value={checkoutPath} />

      {variants.length > 0 ? (
        <div>
          <span className="block text-sm font-medium text-brand-900">{t.product.option}</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {variants.map((v) => (
              <label key={v.id} className="cursor-pointer">
                <input
                  type="radio"
                  name="variantId"
                  value={v.id}
                  checked={variantId === v.id}
                  onChange={() => setVariantId(v.id)}
                  className="peer sr-only"
                />
                <span className="block rounded-lg border border-brand-200 px-3 py-1.5 text-sm text-brand-900/75 transition-colors peer-checked:border-brand-600 peer-checked:bg-brand-50 peer-checked:text-brand-900">
                  {v.name} · {formatMoney(v.priceMinor, currency, locale)}
                </span>
              </label>
            ))}
          </div>
        </div>
      ) : null}

      <div>
        <label htmlFor="quantity" className="block text-sm font-medium text-brand-900">
          {t.product.quantity}
        </label>
        <input
          id="quantity"
          name="quantity"
          type="number"
          min={1}
          max={100}
          required
          value={quantity}
          onChange={(e) => setQuantity(Number(e.target.value))}
          className={inputClass}
        />
      </div>

      <div className="flex items-center justify-between rounded-lg border border-brand-100 bg-brand-50/50 px-4 py-3">
        <div className="text-sm text-brand-900/75">
          {formatMoney(unitPriceMinor, currency, locale)} × {quantitySafe}
        </div>
        <div className="text-lg font-bold text-brand-950">
          {formatMoney(totalMinor, currency, locale)}
        </div>
      </div>

      <fieldset className="space-y-4 rounded-lg border border-brand-100 p-4">
        <legend className="px-1 text-sm font-medium text-brand-900">{t.checkout.shipping}</legend>
        <div>
          <label htmlFor="recipientName" className="block text-sm font-medium text-brand-900">
            {t.checkout.fullName}
          </label>
          <input id="recipientName" name="recipientName" type="text" required className={inputClass} />
        </div>
        <div>
          <label htmlFor="phone" className="block text-sm font-medium text-brand-900">
            {t.checkout.phone}
          </label>
          <input id="phone" name="phone" type="tel" required autoComplete="tel" className={inputClass} />
        </div>
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-brand-900">
            {t.checkout.email}
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            className={inputClass}
          />
          <p className="mt-1 text-xs text-brand-900/75">
            {t.checkout.emailHint}
          </p>
        </div>
        <div>
          <label htmlFor="line1" className="block text-sm font-medium text-brand-900">
            {t.checkout.address}
          </label>
          <input id="line1" name="line1" type="text" required className={inputClass} />
        </div>
        <div>
          <label htmlFor="line2" className="block text-sm font-medium text-brand-900">
            {t.checkout.address2}
          </label>
          <input id="line2" name="line2" type="text" className={inputClass} />
        </div>
        <div>
          <label htmlFor="city" className="block text-sm font-medium text-brand-900">
            {t.checkout.city}
          </label>
          <input id="city" name="city" type="text" required className={inputClass} />
        </div>
      </fieldset>

      <p className="text-sm text-brand-900/75">
        {t.checkout.payment} : <span className="font-medium">{t.checkout.cashOnDelivery}</span>.{" "}
        {t.checkout.payWhenDelivered}
      </p>

      {state.error ? (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      ) : null}

      <SubmitButton
        pendingLabel={t.checkout.placing}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-700 disabled:opacity-60"
      >
        {t.checkout.placeOrder}
      </SubmitButton>
    </form>
  );
}
