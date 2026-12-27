"use client";

import { useActionState } from "react";
import { Spinner } from "@/components/spinner";
import { loginAction } from "@/lib/auth/auth-actions";
import { useT } from "@/components/locale-provider";

const inputClass =
  "mt-1.5 block h-11 w-full rounded-sm border border-sand-300 bg-surface px-3 text-body text-ink outline-none transition-colors duration-150 focus:border-brand-600";

export function LoginForm({ next }: { next?: string }) {
  const t = useT();
  const [state, formAction, pending] = useActionState(loginAction, {});

  return (
    <form action={formAction} className="space-y-4">
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <div>
        <label htmlFor="email" className="block text-body font-medium text-ink">
          {t.auth.email}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="password" className="block text-body font-medium text-ink">
          {t.auth.password}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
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
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-sm bg-clay-600 text-body font-semibold text-white shadow-card transition-[background-color,transform] duration-150 ease-out-quad hover:bg-clay-700 active:translate-y-px disabled:opacity-60"
      >
        {pending ? (
          <>
            <Spinner />
            {t.auth.signingIn}
          </>
        ) : (
          t.auth.signIn
        )}
      </button>
    </form>
  );
}
