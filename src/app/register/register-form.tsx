"use client";

import { useActionState, useState } from "react";
import { Spinner } from "@/components/spinner";
import { registerAction } from "@/lib/auth/auth-actions";

const inputClass =
  "mt-1 block w-full rounded-lg border border-brand-200 bg-surface px-3 py-2 text-sm text-brand-950 outline-none transition-colors focus:border-brand-500";

const ROLES = [
  { value: "BUYER", label: "Buyer", desc: "Shop products" },
  { value: "SELLER", label: "Seller", desc: "Open a store" },
  { value: "CARRIER_OPERATOR", label: "Livreur", desc: "Deliver orders" },
] as const;

function roleLabel(role: string): string {
  if (role === "SELLER") return "Seller";
  if (role === "CARRIER_OPERATOR") return "Livreur";
  return "Buyer";
}

export function RegisterForm({
  initialRole = "BUYER",
  next,
}: {
  initialRole?: string;
  next?: string;
}) {
  const [state, formAction, pending] = useActionState(registerAction, {});
  const [role, setRole] = useState(
    ROLES.some((r) => r.value === initialRole) ? initialRole : "BUYER",
  );

  return (
    <form action={formAction} className="mt-6 space-y-4">
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <div>
        <span className="block text-sm font-medium text-brand-900">
          I want to join as
        </span>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {ROLES.map((r) => {
            const selected = role === r.value;
            return (
              <label
                key={r.value}
                className={`cursor-pointer rounded-xl border p-3 text-center transition-colors ${
                  selected
                    ? "border-brand-500 bg-brand-50"
                    : "border-brand-200 bg-surface hover:border-brand-300"
                }`}
              >
                <input
                  type="radio"
                  name="role"
                  value={r.value}
                  checked={selected}
                  onChange={() => setRole(r.value)}
                  className="sr-only"
                />
                <span className="block text-sm font-semibold text-brand-950">
                  {r.label}
                </span>
                <span className="mt-0.5 block text-xs text-brand-900/60">
                  {r.desc}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      <div>
        <label htmlFor="name" className="block text-sm font-medium text-brand-900">
          Name
        </label>
        <input id="name" name="name" type="text" required autoComplete="name" className={inputClass} />
      </div>
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-brand-900">
          Email
        </label>
        <input id="email" name="email" type="email" required autoComplete="email" className={inputClass} />
      </div>
      <div>
        <label htmlFor="password" className="block text-sm font-medium text-brand-900">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="new-password"
          className={inputClass}
        />
        <p className="mt-1 text-xs text-brand-900/60">
          At least 12 characters, including a letter and a digit.
        </p>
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
            Creating account…
          </>
        ) : (
          `Create ${roleLabel(role)} account`
        )}
      </button>
    </form>
  );
}

