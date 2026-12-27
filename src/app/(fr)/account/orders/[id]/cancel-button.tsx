"use client";

import { useActionState } from "react";
import { cancelOrderAction } from "@/lib/commerce/order-actions";
import { useT } from "@/components/locale-provider";

export function CancelOrderButton({ orderId }: { orderId: string }) {
  const t = useT();
  const [state, formAction, pending] = useActionState(cancelOrderAction, {});

  return (
    <form action={formAction} className="mt-8 border-t border-sand-200 pt-5">
      <input type="hidden" name="orderId" value={orderId} />
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-11 items-center rounded-sm border border-red-200 px-4 text-body font-medium text-red-700 transition-colors duration-150 hover:bg-red-50 disabled:opacity-60"
      >
        {pending ? t.account.cancelling : t.account.cancelOrder}
      </button>
      {state.error ? (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
