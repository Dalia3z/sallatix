"use client";

import { useActionState } from "react";
import { Spinner } from "@/components/spinner";
import { SingleImageUpload } from "@/components/single-image-upload";
import { createMerchantAction } from "@/lib/auth/merchant-actions";

const inputClass =
  "mt-1.5 block h-11 w-full rounded-sm border border-sand-300 bg-surface px-3 text-body text-ink outline-none transition-colors duration-150 focus:border-brand-600";

function FieldError({ message }: { message?: string }) {
  return message ? <p className="mt-1.5 text-meta text-red-700">{message}</p> : null;
}

export function OnboardingForm() {
  const [state, formAction, pending] = useActionState(createMerchantAction, {});

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <div>
        <label htmlFor="storeName" className="block text-body font-medium text-ink">
          Nom de la boutique
        </label>
        <input id="storeName" name="storeName" type="text" required className={inputClass} />
        <FieldError message={state.errors?.storeName} />
      </div>

      <div>
        <label htmlFor="fullName" className="block text-body font-medium text-ink">
          Nom complet, tel qu'il figure sur la CIN
        </label>
        <input id="fullName" name="fullName" type="text" required className={inputClass} />
        <FieldError message={state.errors?.fullName} />
      </div>

      <div>
        <label htmlFor="cinNumber" className="block text-body font-medium text-ink">
          Numéro de la CIN
        </label>
        <input id="cinNumber" name="cinNumber" type="text" required className={inputClass} />
        <FieldError message={state.errors?.cinNumber} />
      </div>

      <div>
        <span className="block text-body font-medium text-ink">
          Photo de la CIN
        </span>
        <div className="mt-1">
          <SingleImageUpload
            name="cinImageUrl"
            purpose="kyc"
            label="Envoyer la photo de la CIN"
          />
        </div>
        <FieldError message={state.errors?.cinImageUrl} />
      </div>

      <p className="rounded-sm border border-sand-200 bg-sand-50 p-3 text-meta text-sand-600">
        Votre demande est examinée par notre équipe. Une fois acceptée, vous
        complétez votre boutique et vous commencez à vendre.
      </p>

      {state.error ? (
        <p role="alert" className="text-body text-red-700">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-sm bg-brand-600 px-5 text-body font-semibold text-white transition-colors duration-150 hover:bg-brand-700 disabled:opacity-60"
      >
        {pending ? (
          <>
            <Spinner />
            Envoi…
          </>
        ) : (
          "Envoyer ma demande"
        )}
      </button>
    </form>
  );
}
