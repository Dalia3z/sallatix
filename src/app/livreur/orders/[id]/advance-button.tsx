"use client";

import { useActionState } from "react";
import { advanceDeliveryAction } from "@/lib/commerce/delivery-actions";

const LABELS: Record<string, string> = {
  READY_FOR_PICKUP: "Accept pickup",
  SHIPMENT_REQUESTED: "Mark picked up",
  SHIPPED: "Mark in transit",
  IN_TRANSIT: "Mark delivered",
  DELIVERY_ATTEMPTED: "Mark delivered",
};

export function AdvanceDeliveryButton({
  orderId,
  status,
}: {
  orderId: string;
  status: string;
}) {
  const [state, formAction, pending] = useActionState(advanceDeliveryAction, {});
  const label = LABELS[status];
  if (!label) return null;

  return (
    <form action={formAction}>
      <input type="hidden" name="orderId" value={orderId} />
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-brand-600 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-brand-700 disabled:opacity-60"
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
