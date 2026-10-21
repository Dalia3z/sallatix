"use client";

import { useActionState } from "react";
import { createMerchantAction } from "@/lib/auth/merchant-actions";

const inputClass =
  "mt-1 block w-full rounded-lg border border-brand-200 bg-surface px-3 py-2 text-sm text-brand-950 outline-none transition-colors focus:border-brand-500";

export function OnboardingForm() {
  const [state, formAction, pending] = useActionState(createMerchantAction, {});

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <div>
        <label htmlFor="name" className="block text-sm font-medium text-brand-900">
          Store name
        </label>
        <input id="name" name="name" type="text" required className={inputClass} />
        {state.errors?.name ? (
          <p className="mt-1 text-xs text-red-600">{state.errors.name}</p>
        ) : null}
      </div>
      <div>
        <label htmlFor="description" className="block text-sm font-medium text-brand-900">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          rows={3}
          className={inputClass}
        />
        {state.errors?.description ? (
          <p className="mt-1 text-xs text-red-600">{state.errors.description}</p>
        ) : null}
      </div>

      {state.error ? (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-700 disabled:opacity-60"
      >
        {pending ? "Creating…" : "Create store"}
      </button>
    </form>
  );
}
