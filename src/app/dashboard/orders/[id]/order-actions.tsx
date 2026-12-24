"use client";

import { useActionState, type ReactNode } from "react";
import {
  advanceFulfillmentAction,
  approveCancellationAction,
  cancelSellerOrderAction,
  confirmOrderAction,
  startFulfillmentAction,
} from "@/lib/commerce/order-actions";
import { nextSellerFulfilmentStep } from "@/lib/commerce/fulfillment";
import { canTransition, type OrderState } from "@/lib/domain/order-state";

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

/**
 * The order's next seller action, plus cancellation whenever the state machine
 * allows it. A buyer-requested cancellation is approved with its own button, so
 * that state shows only that one.
 */
export function OrderActionButtons({ orderId, status }: { orderId: string; status: string }) {
  const cancelForm =
    status === "CANCELLATION_REQUESTED" || !canTransition(status as OrderState, "CANCELLED") ? null : (
      <ActionForm action={cancelSellerOrderAction} orderId={orderId} label="Cancel order" />
    );

  let primary: ReactNode = null;
  if (status === "PENDING_CONFIRMATION") {
    primary = <ActionForm action={confirmOrderAction} orderId={orderId} label="Confirm order" />;
  } else if (status === "CONFIRMED") {
    primary = <ActionForm action={startFulfillmentAction} orderId={orderId} label="Start fulfillment" />;
  } else if (status === "CANCELLATION_REQUESTED") {
    primary = (
      <ActionForm action={approveCancellationAction} orderId={orderId} label="Approve cancellation" />
    );
  } else {
    // Everything between "ready to prepare" and "delivered" is the seller's own
    // fulfilment work; without this the order stalled at preparation forever.
    const step = nextSellerFulfilmentStep(status);
    if (step) {
      primary = <ActionForm action={advanceFulfillmentAction} orderId={orderId} label={step.label} />;
    }
  }

  if (!primary && !cancelForm) return null;
  return (
    <div className="flex flex-wrap items-start gap-2">
      {primary}
      {cancelForm}
    </div>
  );
}
