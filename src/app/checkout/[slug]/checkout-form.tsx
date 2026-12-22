"use client";

import { useActionState, useState } from "react";
import { createOrderAction } from "@/lib/commerce/order-actions";

const inputClass =
  "mt-1 block w-full rounded-lg border border-brand-200 bg-surface px-3 py-2 text-sm text-brand-950 outline-none transition-colors focus:border-brand-500";

export function CheckoutForm({
  productId,
  currency,
  checkoutPath,
}: {
  productId: string;
  currency: string;
  checkoutPath: string;
}) {
  // A stable idempotency key for this form instance prevents duplicate orders
  // if the request is retried or the submit button is pressed twice.
  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `key-${Date.now()}-${Math.random().toString(36).slice(2)}`,
  );
  const [state, formAction, pending] = useActionState(createOrderAction, {});

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="currency" value={currency} />
      <input type="hidden" name="next" value={checkoutPath} />

      <div>
        <label htmlFor="quantity" className="block text-sm font-medium text-brand-900">
          Quantity
        </label>
        <input
          id="quantity"
          name="quantity"
          type="number"
          min={1}
          max={100}
          required
          defaultValue={1}
          className={inputClass}
        />
      </div>

      <fieldset className="space-y-4 rounded-lg border border-brand-100 p-4">
        <legend className="px-1 text-sm font-medium text-brand-900">Shipping information</legend>
        <div>
          <label htmlFor="recipientName" className="block text-sm font-medium text-brand-900">
            Full name
          </label>
          <input id="recipientName" name="recipientName" type="text" required className={inputClass} />
        </div>
        <div>
          <label htmlFor="phone" className="block text-sm font-medium text-brand-900">
            Phone
          </label>
          <input id="phone" name="phone" type="tel" required autoComplete="tel" className={inputClass} />
        </div>
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-brand-900">
            Email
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
            We send your order confirmation here. No account needed.
          </p>
        </div>
        <div>
          <label htmlFor="line1" className="block text-sm font-medium text-brand-900">
            Address
          </label>
          <input id="line1" name="line1" type="text" required className={inputClass} />
        </div>
        <div>
          <label htmlFor="line2" className="block text-sm font-medium text-brand-900">
            Address line 2 (optional)
          </label>
          <input id="line2" name="line2" type="text" className={inputClass} />
        </div>
        <div>
          <label htmlFor="city" className="block text-sm font-medium text-brand-900">
            City
          </label>
          <input id="city" name="city" type="text" required className={inputClass} />
        </div>
      </fieldset>

      <p className="text-sm text-brand-900/70">
        Payment method: <span className="font-medium">Cash on delivery</span>. You will
        pay when your order is delivered.
      </p>

      {state.error ? (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-700 disabled:opacity-60"
      >
        {pending ? "Placing order…" : "Place order"}
      </button>
    </form>
  );
}
