"use client";

import { useActionState } from "react";
import { Spinner } from "@/components/spinner";
import { SingleImageUpload } from "@/components/single-image-upload";
import { updateMerchantProfileAction } from "@/lib/auth/merchant-actions";

const inputClass =
  "mt-1 block w-full rounded-lg border border-brand-200 bg-surface px-3 py-2 text-sm text-brand-950 outline-none transition-colors focus:border-brand-500";

export interface StoreProfile {
  name: string;
  description: string | null;
  logoImageUrl: string | null;
  coverImageUrl: string | null;
  operatingHours: string | null;
  city: string | null;
  region: string | null;
  phone: string | null;
}

function FieldError({ message }: { message?: string }) {
  return message ? <p className="mt-1 text-xs text-red-600">{message}</p> : null;
}

export function StoreSetupForm({ profile }: { profile: StoreProfile | null }) {
  const [state, formAction, pending] = useActionState(
    updateMerchantProfileAction,
    {},
  );

  return (
    <form action={formAction} className="mt-6 space-y-4">
      {state.error ? (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {state.error}
        </p>
      ) : null}

      <div>
        <label htmlFor="name" className="block text-sm font-medium text-brand-900">
          Store name
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          maxLength={120}
          defaultValue={profile?.name ?? ""}
          className={inputClass}
        />
        <FieldError message={state.errors?.name} />
        <p className="mt-1 text-xs text-brand-900/60">
          This is the name buyers see on every product card and on their orders.
        </p>
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-brand-900">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          rows={4}
          defaultValue={profile?.description ?? ""}
          className={inputClass}
        />
        <FieldError message={state.errors?.description} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <span className="block text-sm font-medium text-brand-900">Logo</span>
          <div className="mt-1">
            <SingleImageUpload
              name="logoImageUrl"
              purpose="avatar"
              label="Upload logo"
              defaultImage={profile?.logoImageUrl}
            />
          </div>
        </div>
        <div>
          <span className="block text-sm font-medium text-brand-900">Cover image</span>
          <div className="mt-1">
            <SingleImageUpload
              name="coverImageUrl"
              purpose="avatar"
              label="Upload cover"
              defaultImage={profile?.coverImageUrl}
            />
          </div>
        </div>
      </div>

      <div>
        <label htmlFor="operatingHours" className="block text-sm font-medium text-brand-900">
          Operating hours
        </label>
        <input
          id="operatingHours"
          name="operatingHours"
          type="text"
          placeholder="Mon–Sat 9:00–18:00"
          defaultValue={profile?.operatingHours ?? ""}
          className={inputClass}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="city" className="block text-sm font-medium text-brand-900">
            City
          </label>
          <input
            id="city"
            name="city"
            type="text"
            placeholder="Casablanca"
            defaultValue={profile?.city ?? ""}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="region" className="block text-sm font-medium text-brand-900">
            Region
          </label>
          <input
            id="region"
            name="region"
            type="text"
            placeholder="Casablanca-Settat"
            defaultValue={profile?.region ?? ""}
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label htmlFor="phone" className="block text-sm font-medium text-brand-900">
          Support phone
        </label>
        <input
          id="phone"
          name="phone"
          type="tel"
          placeholder="+212 …"
          defaultValue={profile?.phone ?? ""}
          className={inputClass}
        />
      </div>

      {state.ok ? (
        <p className="text-sm font-medium text-green-600">Saved ✓</p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-700 disabled:opacity-60"
      >
        {pending ? (
          <>
            <Spinner />
            Saving…
          </>
        ) : (
          "Save changes"
        )}
      </button>
    </form>
  );
}
