"use client";

import { useActionState } from "react";
import { Spinner } from "@/components/spinner";
import { lookupOrderAction } from "./actions";
import { useT } from "@/components/locale-provider";

const inputClass =
  "mt-1.5 block h-11 w-full rounded-sm border border-sand-300 bg-surface px-3 text-body text-ink outline-none transition-colors duration-150 focus:border-brand-600";

/**
 * The reference + e-mail lookup. It finds the buyer's signed link and sends
 * them there; the page behind the link is the only place an order is shown.
 */
export function LookupForm() {
  const t = useT();
  const [state, formAction, pending] = useActionState(lookupOrderAction, {});

  return (
    <form action={formAction} className="mt-6 rounded-md border border-sand-200 bg-surface p-5 md:p-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="reference" className="block text-body font-medium text-ink">
            {t.order.lookupReference}
          </label>
          <input
            id="reference"
            name="reference"
            type="text"
            required
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="ORD-1A2B3C4D"
            aria-describedby="reference-hint"
            className={`${inputClass} font-mono uppercase`}
          />
          <p id="reference-hint" className="mt-1.5 text-meta text-sand-600">
            {t.order.lookupReferenceHint}
          </p>
        </div>

        <div>
          <label htmlFor="lookup-email" className="block text-body font-medium text-ink">
            {t.order.lookupEmail}
          </label>
          <input
            id="lookup-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            inputMode="email"
            aria-describedby="lookup-email-hint"
            className={inputClass}
          />
          <p id="lookup-email-hint" className="mt-1.5 text-meta text-sand-600">
            {t.order.lookupEmailHint}
          </p>
        </div>
      </div>

      {state.error ? (
        <p role="alert" className="mt-4 rounded-sm border border-sand-300 bg-sand-50 px-3 py-2.5 text-body text-red-700">
          {state.error}
        </p>
      ) : null}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-12 items-center gap-2 rounded-sm bg-clay-600 px-6 text-body font-semibold text-white shadow-card transition-[background-color,transform] duration-150 ease-out-quad hover:bg-clay-700 active:translate-y-px disabled:opacity-60"
        >
          {pending ? <Spinner /> : null}
          {pending ? t.order.lookupSearching : t.order.lookupSubmit}
        </button>
        <p className="text-meta text-sand-600">{t.order.lookupPrivacy}</p>
      </div>
    </form>
  );
}
