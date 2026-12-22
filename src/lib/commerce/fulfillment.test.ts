import { describe, expect, it } from "vitest";
import { canTransition, type OrderState } from "@/lib/domain/order-state";
import { nextSellerFulfilmentStep } from "./fulfillment";

describe("nextSellerFulfilmentStep", () => {
  it("starts at the state the seller dashboard used to dead-end on", () => {
    expect(nextSellerFulfilmentStep("AWAITING_SHIPMENT_PREPARATION")).toEqual({
      next: "READY_FOR_PICKUP",
      label: "Mark ready for pickup",
    });
  });

  it("walks an order from preparation to delivered", () => {
    const visited: OrderState[] = ["AWAITING_SHIPMENT_PREPARATION"];
    let status: string = "AWAITING_SHIPMENT_PREPARATION";
    for (let guard = 0; guard < 10; guard += 1) {
      const step = nextSellerFulfilmentStep(status);
      if (!step) break;
      status = step.next;
      visited.push(step.next);
    }
    expect(visited).toEqual([
      "AWAITING_SHIPMENT_PREPARATION",
      "READY_FOR_PICKUP",
      "SHIPMENT_REQUESTED",
      "SHIPPED",
      "IN_TRANSIT",
      "DELIVERED",
    ]);
  });

  it("only proposes transitions the state machine allows", () => {
    for (const status of [
      "AWAITING_SHIPMENT_PREPARATION",
      "READY_FOR_PICKUP",
      "SHIPMENT_REQUESTED",
      "SHIPPED",
      "IN_TRANSIT",
      "DELIVERY_ATTEMPTED",
    ]) {
      const step = nextSellerFulfilmentStep(status);
      expect(step).not.toBeNull();
      expect(canTransition(status as OrderState, step!.next)).toBe(true);
    }
  });

  it("has no step for states the seller does not drive", () => {
    for (const status of [
      "PENDING_CONFIRMATION",
      "CONFIRMED",
      "DELIVERED",
      "CLOSED",
      "CANCELLED",
      "RETURNED",
      "NOT_A_STATE",
    ]) {
      expect(nextSellerFulfilmentStep(status)).toBeNull();
    }
  });
});
