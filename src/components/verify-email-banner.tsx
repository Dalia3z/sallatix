"use client";

import { useActionState } from "react";
import { Spinner } from "@/components/spinner";
import { resendVerificationAction } from "@/lib/auth/auth-actions";
import { useT } from "@/components/locale-provider";

/** Banner shown to signed-in users whose email is not yet verified. */
export function VerifyEmailBanner() {
  const t = useT();
  const [state, action, pending] = useActionState(resendVerificationAction, {});

  return (
    <div className="border-b border-accent-400/40 bg-accent-400/10">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-2 px-4 py-2 text-sm">
        <span className="text-brand-900/80">
          {t.auth.verifyBanner}
        </span>
        <form action={action} className="inline-flex items-center gap-2">
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {pending ? <Spinner className="h-3 w-3" /> : null}
            {state.ok ? t.auth.sent : t.auth.resend}
          </button>
          {state.error ? (
            <span className="text-xs text-red-600">{state.error}</span>
          ) : null}
        </form>
      </div>
    </div>
  );
}
