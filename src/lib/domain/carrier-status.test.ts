import { describe, expect, it } from "vitest";
import {
  indicatesDelivery,
  isTerminalShipmentStatus,
  normalizeCarrierStatus,
} from "./carrier-status";

describe("carrier status normalization (mock)", () => {
  it("normalizes known mock statuses case-insensitively", () => {
    expect(normalizeCarrierStatus("mock", "Delivered")).toBe("DELIVERED");
    expect(normalizeCarrierStatus("mock", "IN TRANSIT")).toBe("IN_TRANSIT");
    expect(normalizeCarrierStatus("mock", "out for delivery")).toBe(
      "OUT_FOR_DELIVERY",
    );
  });

  it("returns UNKNOWN for unrecognized mock statuses", () => {
    expect(normalizeCarrierStatus("mock", "teleported")).toBe("UNKNOWN");
  });

  it("returns UNKNOWN for unknown providers", () => {
    expect(normalizeCarrierStatus("nonexistent", "delivered")).toBe("UNKNOWN");
  });
});

describe("carrier status normalization (digylog — UNVERIFIED)", () => {
  it("does not fabricate a mapping for Digylog statuses", () => {
    // Digylog's real status vocabulary is not yet verified from official docs,
    // so every status must normalize to UNKNOWN rather than be guessed.
    expect(normalizeCarrierStatus("digylog", "delivered")).toBe("UNKNOWN");
    expect(normalizeCarrierStatus("digylog", "LIVRE")).toBe("UNKNOWN");
    expect(normalizeCarrierStatus("digylog", "anything")).toBe("UNKNOWN");
  });
});

describe("shipment status helpers", () => {
  it("identifies terminal shipment statuses", () => {
    expect(isTerminalShipmentStatus("DELIVERED")).toBe(true);
    expect(isTerminalShipmentStatus("RETURNED")).toBe(true);
    expect(isTerminalShipmentStatus("CANCELLED")).toBe(true);
    expect(isTerminalShipmentStatus("IN_TRANSIT")).toBe(false);
  });

  it("identifies delivery evidence", () => {
    expect(indicatesDelivery("DELIVERED")).toBe(true);
    expect(indicatesDelivery("DELIVERY_ATTEMPTED")).toBe(false);
  });
});
