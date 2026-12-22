import { describe, expect, it } from "vitest";
import {
  amountUntilFreeDeliveryMinor,
  deliveryIsCharged,
  resolveDeliveryFeeMinor,
  resolveOrderTotals,
  type DeliveryConfig,
} from "./delivery";

const included: DeliveryConfig = {
  mode: "included",
  feeMinor: 0,
  freeAboveMinor: null,
  currency: "MAD",
};

const charged: DeliveryConfig = {
  mode: "charged",
  feeMinor: 3000,
  freeAboveMinor: 50000,
  currency: "MAD",
};

const chargedNoThreshold: DeliveryConfig = {
  mode: "charged",
  feeMinor: 3500,
  freeAboveMinor: null,
  currency: "MAD",
};

describe("resolveDeliveryFeeMinor", () => {
  it("charges nothing when delivery is included in the price", () => {
    expect(resolveDeliveryFeeMinor(1000, included)).toBe(0);
    expect(resolveDeliveryFeeMinor(900000, included)).toBe(0);
  });

  it("charges the configured fee below the free-delivery threshold", () => {
    expect(resolveDeliveryFeeMinor(1000, charged)).toBe(3000);
    expect(resolveDeliveryFeeMinor(49999, charged)).toBe(3000);
  });

  it("is free exactly at and above the threshold", () => {
    expect(resolveDeliveryFeeMinor(50000, charged)).toBe(0);
    expect(resolveDeliveryFeeMinor(50001, charged)).toBe(0);
  });

  it("applies the threshold to the goods subtotal, not to a total with delivery", () => {
    // 48 000 + 3 000 = 51 000, which is over 500 MAD once delivery is added.
    // The threshold must still be judged on the 48 000 subtotal.
    expect(resolveDeliveryFeeMinor(48000, charged)).toBe(3000);
  });

  it("charges the flat fee on every order when there is no threshold", () => {
    expect(resolveDeliveryFeeMinor(1000, chargedNoThreshold)).toBe(3500);
    expect(resolveDeliveryFeeMinor(500000, chargedNoThreshold)).toBe(3500);
  });

  it("charges nothing for an empty or invalid subtotal", () => {
    expect(resolveDeliveryFeeMinor(0, charged)).toBe(0);
    expect(resolveDeliveryFeeMinor(-500, charged)).toBe(0);
    expect(resolveDeliveryFeeMinor(Number.NaN, charged)).toBe(0);
  });

  it("treats a zero-fee charged mode as no charge", () => {
    expect(deliveryIsCharged({ ...charged, feeMinor: 0 })).toBe(false);
    expect(resolveDeliveryFeeMinor(1000, { ...charged, feeMinor: 0 })).toBe(0);
  });
});

describe("resolveOrderTotals", () => {
  it("adds delivery to the total when the rule charges it", () => {
    expect(resolveOrderTotals(12000, charged)).toEqual({
      subtotalMinor: 12000,
      deliveryFeeMinor: 3000,
      totalMinor: 15000,
    });
  });

  it("leaves the total equal to the subtotal when delivery is included", () => {
    expect(resolveOrderTotals(12000, included)).toEqual({
      subtotalMinor: 12000,
      deliveryFeeMinor: 0,
      totalMinor: 12000,
    });
  });

  it("leaves the total equal to the subtotal above the threshold", () => {
    expect(resolveOrderTotals(50000, charged)).toEqual({
      subtotalMinor: 50000,
      deliveryFeeMinor: 0,
      totalMinor: 50000,
    });
  });
});

describe("amountUntilFreeDeliveryMinor", () => {
  it("is the distance to the threshold when the rule charges delivery", () => {
    expect(amountUntilFreeDeliveryMinor(12000, charged)).toBe(38000);
  });

  it("is null at or above the threshold", () => {
    expect(amountUntilFreeDeliveryMinor(50000, charged)).toBeNull();
  });

  it("is null when delivery is included or has no threshold", () => {
    expect(amountUntilFreeDeliveryMinor(12000, included)).toBeNull();
    expect(amountUntilFreeDeliveryMinor(12000, chargedNoThreshold)).toBeNull();
  });
});
