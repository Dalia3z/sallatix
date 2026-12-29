"use client";

import { useActionState } from "react";
import { cancelOrderAction } from "@/lib/commerce/order-actions";
import { useT } from "@/components/locale-provider";
import { SubmitButton } from "@/components/submit-button";

export function CancelOrderButton({ orderId }: { orderId: string }) {
  const t = useT();
  const [state, formAction] = useActionState(cancelOrderAction, {});

  return (
    <form action={formAction} className="mt-8 border-t border-sand-200 pt-5">
      <input type="hidden" name="orderId" value={orderId} />
      <SubmitButton
        pendingLabel={t.account.cancelling}
        className="inline-flex h-11 items-center gap-2 rounded-sm border border-red-200 px-4 text-body font-medium text-red-700 transition-colors duration-150 hover:bg-red-50 disabled:opacity-60"
      >
        {t.account.cancelOrder}
      </SubmitButton>
      {state.error ? (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
