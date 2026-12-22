import type { OrderState } from "@/lib/domain/order-state";

export interface FulfilmentStep {
  readonly next: OrderState;
  readonly label: string;
}

/**
 * The seller's next fulfilment step for each order state.
 *
 * A single-seller store has nobody to hand the parcel to: the seller prepares
 * it, ships it and closes the delivery, so the seller needs a control for every
 * state between "preparation" and "delivered". The delivery dashboard
 * (/livreur, CARRIER_OPERATOR) keeps driving the same states for stores that do
 * hand parcels to a courier. Both paths go through the order state machine in
 * domain/order-state.ts, so neither can skip a state and the order history stays
 * complete.
 */
const SELLER_FULFILMENT_STEPS: Readonly<Record<string, FulfilmentStep>> = {
  AWAITING_SHIPMENT_PREPARATION: {
    next: "READY_FOR_PICKUP",
    label: "Mark ready for pickup",
  },
  READY_FOR_PICKUP: { next: "SHIPMENT_REQUESTED", label: "Request pickup" },
  SHIPMENT_REQUESTED: { next: "SHIPPED", label: "Mark shipped" },
  SHIPPED: { next: "IN_TRANSIT", label: "Mark in transit" },
  IN_TRANSIT: { next: "DELIVERED", label: "Mark delivered" },
  DELIVERY_ATTEMPTED: { next: "DELIVERED", label: "Mark delivered" },
};

/** The seller's next step for an order status, or null when there is none. */
export function nextSellerFulfilmentStep(status: string): FulfilmentStep | null {
  return SELLER_FULFILMENT_STEPS[status] ?? null;
}
