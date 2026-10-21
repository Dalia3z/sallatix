import { describe, expect, it } from "vitest";
import {
  canTransition,
  isTerminal,
  transition,
  OrderStateError,
} from "./order-state";

describe("order state machine: happy path", () => {
  it("allows the standard forward lifecycle", () => {
    const path = [
      "PENDING_CONFIRMATION",
      "CONFIRMED",
      "AWAITING_SHIPMENT_PREPARATION",
      "READY_FOR_PICKUP",
      "SHIPMENT_REQUESTED",
      "SHIPPED",
      "IN_TRANSIT",
      "DELIVERY_ATTEMPTED",
      "DELIVERED",
      "CLOSED",
    ] as const;
    for (let i = 0; i < path.length - 1; i++) {
      expect(
        canTransition(path[i]!, path[i + 1]!),
        `${path[i]} -> ${path[i + 1]}`,
      ).toBe(true);
      transition(path[i]!, path[i + 1]!);
    }
  });

  it("treats CLOSED as terminal", () => {
    expect(isTerminal("CLOSED")).toBe(true);
    expect(isTerminal("DELIVERED")).toBe(false);
    expect(canTransition("CLOSED", "RETURNED")).toBe(false);
  });
});

describe("order state machine: illegal transitions", () => {
  it("rejects skipping states", () => {
    expect(canTransition("PENDING_CONFIRMATION", "DELIVERED")).toBe(false);
    expect(() => transition("PENDING_CONFIRMATION", "DELIVERED")).toThrow(
      OrderStateError,
    );
  });

  it("rejects reversing the lifecycle arbitrarily", () => {
    expect(canTransition("DELIVERED", "IN_TRANSIT")).toBe(false);
    expect(canTransition("CLOSED", "DELIVERED")).toBe(false);
  });

  it("throws OrderStateError with the offending transition", () => {
    try {
      transition("CONFIRMED", "DELIVERED");
      throw new Error("should have thrown");
    } catch (err) {
      expect(err).toBeInstanceOf(OrderStateError);
      expect((err as OrderStateError).message).toContain("CONFIRMED -> DELIVERED");
    }
  });
});

describe("order state machine: cancellation", () => {
  it("supports request then cancellation", () => {
    expect(canTransition("CONFIRMED", "CANCELLATION_REQUESTED")).toBe(true);
    expect(canTransition("CANCELLATION_REQUESTED", "CANCELLED")).toBe(true);
    expect(canTransition("CANCELLED", "CLOSED")).toBe(true);
  });

  it("supports a denied cancellation returning to a prior active state", () => {
    expect(canTransition("CANCELLATION_REQUESTED", "CONFIRMED")).toBe(true);
    expect(canTransition("CANCELLATION_REQUESTED", "SHIPPED")).toBe(true);
  });
});

describe("order state machine: returns", () => {
  it("supports the return path", () => {
    expect(canTransition("DELIVERED", "RETURN_REQUESTED")).toBe(true);
    expect(canTransition("RETURN_REQUESTED", "RETURN_IN_TRANSIT")).toBe(true);
    expect(canTransition("RETURN_IN_TRANSIT", "RETURNED")).toBe(true);
    expect(canTransition("RETURNED", "CLOSED")).toBe(true);
  });

  it("supports dispute from delivered", () => {
    expect(canTransition("DELIVERED", "DELIVERY_DISPUTED")).toBe(true);
    expect(canTransition("DELIVERY_DISPUTED", "CLOSED")).toBe(true);
  });
});
