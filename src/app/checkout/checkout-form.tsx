"use client";

import { useActionState, useState } from "react";
import { Spinner } from "@/components/spinner";
import { createCheckoutAction } from "@/lib/commerce/checkout-actions";
import { t } from "@/lib/i18n";

const inputClass =
  "mt-1 block w-full rounded-lg border border-brand-200 bg-surface px-3 py-2 text-sm text-brand-950 outline-none transition-colors focus:border-brand-500";

export function CheckoutForm({ signedIn = true }: { signedIn?: boolean }) {
  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `key-${Date.now()}-${Math.random().toString(36).slice(2)}`,
  );
  const [state, formAction, pending] = useActionState(createCheckoutAction, {});

  return (
    <form action={formAction} className="mt-8 space-y-4">
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />

      <fieldset className="space-y-4 rounded-lg border border-brand-100 p-4">
        <legend className="px-1 text-sm font-medium text-brand-900">
          {t.checkout.shipping}
        </legend>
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
          <p className="mt-1 text-xs text-brand-900/60">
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

      {state.error ? (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      ) : null}

      <p className="text-sm text-brand-900/70">
        {t.checkout.payment} : <span className="font-medium">{t.checkout.cashOnDelivery}</span>.{" "}
        {t.checkout.payWhenDelivered}
      </p>

      {!signedIn ? (
        <p className="text-xs text-brand-900/60">
          {t.checkout.noAccount}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-brand-700 disabled:opacity-60"
      >
        {pending ? (
          <>
            <Spinner />
            {t.checkout.placing}
          </>
        ) : (
          {t.checkout.placeOrder}
        )}
      </button>
    </form>
  );
}
