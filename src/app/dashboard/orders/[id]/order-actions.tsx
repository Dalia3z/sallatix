"use client";

import { useActionState } from "react";
import {
  approveCancellationAction,
  confirmOrderAction,
  startFulfillmentAction,
} from "@/lib/commerce/order-actions";

function ActionForm({
  action,
  orderId,
  label,
}: {
  action: (prev: { error?: string }, formData: FormData) => Promise<{ error?: string }>;
  orderId: string;
  label: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction}>
      <input type="hidden" name="orderId" value={orderId} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
      >
        {pending ? "Updating…" : label}
      </button>
      {state.error ? (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}

export function OrderActionButtons({ orderId, status }: { orderId: string; status: string }) {
  if (status === "PENDING_CONFIRMATION") {
    return <ActionForm action={confirmOrderAction} orderId={orderId} label="Confirm order" />;
  }
  if (status === "CONFIRMED") {
    return <ActionForm action={startFulfillmentAction} orderId={orderId} label="Start fulfillment" />;
  }
  if (status === "CANCELLATION_REQUESTED") {
    return (
      <ActionForm action={approveCancellationAction} orderId={orderId} label="Approve cancellation" />
    );
  }
  return null;
}
