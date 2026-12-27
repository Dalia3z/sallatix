"use client";

import { useActionState, useState, type ReactNode } from "react";
import { Spinner } from "@/components/spinner";
import { createCheckoutAction } from "@/lib/commerce/checkout-actions";
import { useT } from "@/components/locale-provider";

const inputClass =
  "mt-1.5 block h-11 w-full rounded-sm border border-sand-300 bg-surface px-3 text-body text-ink outline-none transition-colors duration-150 focus:border-brand-600";

export function CheckoutForm({
  signedIn = true,
  summary,
}: {
  signedIn?: boolean;
  /** Order summary, rendered above the place-order button on small screens. */
  summary?: ReactNode;
}) {
  const t = useT();
  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `key-${Date.now()}-${Math.random().toString(36).slice(2)}`,
  );
  const [state, formAction, pending] = useActionState(createCheckoutAction, {});

  return (
    <form action={formAction} className="mt-8 space-y-4">
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />

      <fieldset className="space-y-4 rounded-md border border-sand-200 p-4 md:p-5">
        <legend className="px-1.5 text-meta font-semibold uppercase tracking-[0.12em] text-sand-600">
          {t.checkout.shipping}
        </legend>
        <div>
          <label htmlFor="recipientName" className="block text-body font-medium text-ink">
            {t.checkout.fullName}
          </label>
          <input id="recipientName" name="recipientName" type="text" required className={inputClass} />
        </div>
        <div>
          <label htmlFor="phone" className="block text-body font-medium text-ink">
            {t.checkout.phone}
          </label>
          <input id="phone" name="phone" type="tel" required autoComplete="tel" className={inputClass} />
        </div>
        <div>
          <label htmlFor="email" className="block text-body font-medium text-ink">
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
          <p className="mt-1 text-meta text-sand-600">
            {t.checkout.emailHint}
          </p>
        </div>
        <div>
          <label htmlFor="line1" className="block text-body font-medium text-ink">
            {t.checkout.address}
          </label>
          <input id="line1" name="line1" type="text" required className={inputClass} />
        </div>
        <div>
          <label htmlFor="line2" className="block text-body font-medium text-ink">
            {t.checkout.address2}
          </label>
          <input id="line2" name="line2" type="text" className={inputClass} />
        </div>
        <div>
          <label htmlFor="city" className="block text-body font-medium text-ink">
            {t.checkout.city}
          </label>
          <input id="city" name="city" type="text" required className={inputClass} />
        </div>
      </fieldset>

      {state.error ? (
        <p role="alert" className="text-body text-red-700">
          {state.error}
        </p>
      ) : null}

      <p className="text-body text-sand-700">
        {t.checkout.payment} : <span className="font-medium">{t.checkout.cashOnDelivery}</span>.{" "}
        {t.checkout.payWhenDelivered}
      </p>

      {!signedIn ? (
        <p className="text-meta text-sand-600">
          {t.checkout.noAccount}
        </p>
      ) : null}

      {summary ? <div className="pt-2 lg:hidden">{summary}</div> : null}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-sm bg-clay-600 text-body font-semibold text-white shadow-card transition-[background-color,transform] duration-150 ease-out-quad hover:bg-clay-700 active:translate-y-px disabled:opacity-60"
      >
        {pending ? (
          <>
            <Spinner />
            {t.checkout.placing}
          </>
        ) : (
          t.checkout.placeOrder
        )}
      </button>
    </form>
  );
}
