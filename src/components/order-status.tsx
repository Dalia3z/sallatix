import { getT } from "@/lib/i18n";

/**
 * The buyer's view of an order state. The database speaks in enums
 * (PENDING_CONFIRMATION, AWAITING_SHIPMENT_PREPARATION); a buyer reads French.
 */
export function orderStateLabel(state: string | null | undefined): string {
  const t = getT();
  // Written out one state at a time rather than indexed off the dictionary:
  // the i18n check can only see keys that are named, and a bracket access made
  // it report the whole block as missing.
  switch ((state ?? "").toUpperCase()) {
    case "PENDING_CONFIRMATION":
      return t.orderStates.PENDING_CONFIRMATION;
    case "CONFIRMED":
      return t.orderStates.CONFIRMED;
    case "AWAITING_SHIPMENT_PREPARATION":
      return t.orderStates.AWAITING_SHIPMENT_PREPARATION;
    case "SHIPMENT_REQUESTED":
      return t.orderStates.SHIPMENT_REQUESTED;
    case "SHIPPED":
      return t.orderStates.SHIPPED;
    case "IN_TRANSIT":
      return t.orderStates.IN_TRANSIT;
    case "READY_FOR_PICKUP":
      return t.orderStates.READY_FOR_PICKUP;
    case "DELIVERY_ATTEMPTED":
      return t.orderStates.DELIVERY_ATTEMPTED;
    case "DELIVERED":
      return t.orderStates.DELIVERED;
    case "DELIVERY_DISPUTED":
      return t.orderStates.DELIVERY_DISPUTED;
    case "CANCELLATION_REQUESTED":
      return t.orderStates.CANCELLATION_REQUESTED;
    case "CANCELLED":
      return t.orderStates.CANCELLED;
    case "RETURN_REQUESTED":
      return t.orderStates.RETURN_REQUESTED;
    case "RETURN_IN_TRANSIT":
      return t.orderStates.RETURN_IN_TRANSIT;
    case "RETURNED":
      return t.orderStates.RETURNED;
    case "CLOSED":
      return t.orderStates.CLOSED;
    default:
      return t.account.historyUpdate;
  }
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
  const t = getT();
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm border border-sand-200 px-2 py-1 text-meta font-medium text-ink">
      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${dotClass(state)}`} />
      {orderStateLabel(state)}
    </span>
  );
}
