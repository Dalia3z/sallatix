import { t } from "@/lib/i18n";

/**
 * The buyer's view of an order state. The database speaks in enums
 * (PENDING_CONFIRMATION, AWAITING_SHIPMENT_PREPARATION); a buyer reads French.
 */
export function orderStateLabel(state: string | null | undefined): string {
  if (!state) return t.account.historyUpdate;
  return t.account.states[state] ?? t.account.historyUpdate;
}

function dotClass(state: string | null | undefined): string {
  const v = (state ?? "").toUpperCase();
  if (["DELIVERED", "CLOSED"].includes(v)) return "bg-brand-600";
  if (["CANCELLED", "RETURNED", "DELIVERY_DISPUTED"].includes(v)) return "bg-red-600";
  if (["SHIPPED", "IN_TRANSIT", "RETURN_IN_TRANSIT", "READY_FOR_PICKUP", "SHIPMENT_REQUESTED"].includes(v))
    return "bg-ink";
  return "bg-sand-400";
}

export function OrderStateBadge({ state }: { state: string | null | undefined }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm border border-sand-200 px-2 py-1 text-meta font-medium text-ink">
      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${dotClass(state)}`} />
      {orderStateLabel(state)}
    </span>
  );
}
