"use client";

import { useActionState } from "react";
import { Spinner } from "@/components/spinner";
import {
  claimStoreAction,
  type ClaimStoreState,
} from "@/lib/store/claim-actions";
import type { ClaimableStore } from "@/lib/store/claimable-store";

const inputClass =
  "mt-1 block w-full rounded-lg border border-brand-200 bg-surface px-3 py-2 text-sm text-brand-950 outline-none transition-colors focus:border-brand-500";

/**
 * Shown to a signed-in person whose account owns no store, when the database
 * holds a store owned by a leftover fixture account. Without this the store can
 * never be managed: no settings, no orders, no name change.
 */
export function ClaimStorePanel({
  store,
  defaultName,
}: {
  store: ClaimableStore;
  defaultName: string;
}) {
  const [state, formAction, pending] = useActionState<ClaimStoreState, FormData>(
    claimStoreAction,
    {},
  );

  return (
    <div className="rounded-2xl border border-accent-400/40 bg-accent-400/10 p-5">
      <h2 className="font-semibold text-brand-950">
        This store is not linked to any account
      </h2>
      <p className="mt-2 text-sm text-brand-900/80">
        <span className="font-medium">{store.name}</span> is live with{" "}
        {store.productCount} product{store.productCount === 1 ? "" : "s"}, but its
        owner record is a leftover test account ({store.ownerEmail}) that nobody
        can sign in as. That is why the store settings do not open and the store
        name cannot be changed.
      </p>
      <p className="mt-2 text-sm text-brand-900/80">
        If this is your store, link it to your account. Its address does not
        change.
      </p>
      <form action={formAction} className="mt-4 space-y-3">
        <div>
          <label
            htmlFor="claim-name"
            className="block text-sm font-medium text-brand-900"
          >
            Store name
          </label>
          <input
            id="claim-name"
            name="name"
            type="text"
            required
            maxLength={120}
            defaultValue={defaultName}
            className={inputClass}
          />
        </div>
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
              Linking…
            </>
          ) : (
            "Link this store to my account"
          )}
        </button>
      </form>
    </div>
  );
}
