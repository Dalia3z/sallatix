"use client";

import { useActionState } from "react";
import { Spinner } from "@/components/spinner";
import { SingleImageUpload } from "@/components/single-image-upload";
import { createMerchantAction } from "@/lib/auth/merchant-actions";

const inputClass =
  "mt-1 block w-full rounded-lg border border-brand-200 bg-surface px-3 py-2 text-sm text-brand-950 outline-none transition-colors focus:border-brand-500";

function FieldError({ message }: { message?: string }) {
  return message ? <p className="mt-1 text-xs text-red-600">{message}</p> : null;
}

export function OnboardingForm() {
  const [state, formAction, pending] = useActionState(createMerchantAction, {});

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <div>
        <label htmlFor="storeName" className="block text-sm font-medium text-brand-900">
          Store name
        </label>
        <input id="storeName" name="storeName" type="text" required className={inputClass} />
        <FieldError message={state.errors?.storeName} />
      </div>

      <div>
        <label htmlFor="fullName" className="block text-sm font-medium text-brand-900">
          Full legal name
        </label>
        <input id="fullName" name="fullName" type="text" required className={inputClass} />
        <FieldError message={state.errors?.fullName} />
      </div>

      <div>
        <label htmlFor="cinNumber" className="block text-sm font-medium text-brand-900">
          CIN number
        </label>
        <input id="cinNumber" name="cinNumber" type="text" required className={inputClass} />
        <FieldError message={state.errors?.cinNumber} />
      </div>

      <div>
        <span className="block text-sm font-medium text-brand-900">
          National ID (CIN) photo
        </span>
        <div className="mt-1">
          <SingleImageUpload
            name="cinImageUrl"
            purpose="kyc"
            label="Upload CIN photo"
          />
        </div>
        <FieldError message={state.errors?.cinImageUrl} />
      </div>

      <p className="rounded-lg bg-brand-50 p-3 text-xs text-brand-900/70">
        Your application will be reviewed by our team. Once approved, you can
        complete your store and start selling.
      </p>

      {state.error ? (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-700 disabled:opacity-60"
      >
        {pending ? (
          <>
            <Spinner />
            Submitting…
          </>
        ) : (
          "Submit application"
        )}
      </button>
    </form>
  );
}
