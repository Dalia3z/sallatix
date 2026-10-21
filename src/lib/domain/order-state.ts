/**
 * Order state machine.
 *
 * A single `status` string is insufficient to represent an order's independent
 * commercial, payment, fulfillment and settlement lifecycles. This module owns
 * the *commercial/fulfillment* order state machine; payment, shipment and COD
 * settlement states are modelled separately (see carrier-status.ts and
 * cod-reconciliation.ts).
 *
 * Transitions are explicit and enforced. There is no free-form status string.
 */

export type OrderState =
  | "PENDING_CONFIRMATION"
  | "CONFIRMED"
  | "AWAITING_SHIPMENT_PREPARATION"
  | "READY_FOR_PICKUP"
  | "SHIPMENT_REQUESTED"
  | "SHIPPED"
  | "IN_TRANSIT"
  | "DELIVERY_ATTEMPTED"
  | "DELIVERED"
  | "DELIVERY_DISPUTED"
  | "CANCELLATION_REQUESTED"
  | "CANCELLED"
  | "RETURN_REQUESTED"
  | "RETURN_IN_TRANSIT"
  | "RETURNED"
  | "CLOSED";

/**
 * Permitted forward transitions. Cancellation is modelled as an explicit
 * "requested" state; a denied cancellation returns to the state it came from
 * (the caller supplies the prior state, which must be an active state).
 */
export const ALLOWED_TRANSITIONS: Record<OrderState, readonly OrderState[]> = {
  PENDING_CONFIRMATION: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["AWAITING_SHIPMENT_PREPARATION", "CANCELLATION_REQUESTED", "CANCELLED"],
  AWAITING_SHIPMENT_PREPARATION: ["READY_FOR_PICKUP", "CANCELLATION_REQUESTED", "CANCELLED"],
  READY_FOR_PICKUP: ["SHIPMENT_REQUESTED", "CANCELLATION_REQUESTED"],
  SHIPMENT_REQUESTED: ["SHIPPED", "CANCELLATION_REQUESTED"],
  SHIPPED: ["IN_TRANSIT", "DELIVERY_ATTEMPTED"],
  IN_TRANSIT: ["DELIVERY_ATTEMPTED", "DELIVERED", "RETURN_REQUESTED"],
  DELIVERY_ATTEMPTED: ["IN_TRANSIT", "DELIVERED", "RETURN_REQUESTED"],
  DELIVERED: ["DELIVERY_DISPUTED", "RETURN_REQUESTED", "CLOSED"],
  DELIVERY_DISPUTED: ["RETURN_REQUESTED", "CLOSED"],
  CANCELLATION_REQUESTED: [
    "CANCELLED",
    // Denied cancellation returns to the prior active state.
    "CONFIRMED",
    "AWAITING_SHIPMENT_PREPARATION",
    "READY_FOR_PICKUP",
    "SHIPMENT_REQUESTED",
    "SHIPPED",
    "IN_TRANSIT",
  ],
  CANCELLED: ["CLOSED"],
  RETURN_REQUESTED: ["RETURN_IN_TRANSIT", "CLOSED"],
  RETURN_IN_TRANSIT: ["RETURNED", "CLOSED"],
  RETURNED: ["CLOSED"],
  CLOSED: [],
};

export const TERMINAL_STATES: readonly OrderState[] = ["CLOSED"];

export class OrderStateError extends Error {
  readonly code = "ILLEGAL_TRANSITION";
  constructor(from: OrderState, to: OrderState) {
    super(`Illegal order state transition: ${from} -> ${to}`);
    this.name = "OrderStateError";
  }
}

export function canTransition(from: OrderState, to: OrderState): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function assertTransition(from: OrderState, to: OrderState): void {
  if (!canTransition(from, to)) {
    throw new OrderStateError(from, to);
  }
}

/** Validate a transition and return a normalized transition record. */
export function transition(
  from: OrderState,
  to: OrderState,
): { from: OrderState; to: OrderState } {
  assertTransition(from, to);
  return { from, to };
}

export function isTerminal(state: OrderState): boolean {
  return TERMINAL_STATES.includes(state);
}
