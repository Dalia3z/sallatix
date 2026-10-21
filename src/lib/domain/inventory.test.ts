import { describe, expect, it } from "vitest";
import {
  adjust,
  available,
  createState,
  deduct,
  release,
  reserve,
  restock,
} from "./inventory";

const base = () =>
  createState([
    { sku: "X", onHand: 50, reserved: 0 },
    { sku: "A", onHand: 5, reserved: 0 },
    { sku: "K", onHand: 100, reserved: 0 },
  ]);

describe("inventory: reserve", () => {
  it("reserves available stock without changing on-hand", () => {
    const s0 = base();
    const res = reserve(s0, "X", 3, "order-1");
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.state.lines.get("X")).toMatchObject({ onHand: 50, reserved: 3 });
    expect(available(res.state.lines.get("X")!)).toBe(47);
    expect(res.movement.reason).toBe("ORDER_RESERVATION");
    // Original state is unchanged (pure function).
    expect(s0.lines.get("X")!.reserved).toBe(0);
  });

  it("prevents overselling", () => {
    expect(() => reserve(base(), "A", 6)).toThrow(/Insufficient available stock/);
  });

  it("allows reserving exactly the available quantity", () => {
    const res = reserve(base(), "A", 5);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(available(res.state.lines.get("A")!)).toBe(0);
  });

  it("rejects unknown SKU and invalid quantities", () => {
    expect(() => reserve(base(), "NOPE", 1)).toThrow(/No inventory line/);
    expect(() => reserve(base(), "X", 0)).toThrow(/positive integer/);
    expect(() => reserve(base(), "X", -1)).toThrow(/positive integer/);
    expect(() => reserve(base(), "X", 1.5)).toThrow(/positive integer/);
  });
});

describe("inventory: release", () => {
  it("releases a reservation", () => {
    const s1 = reserve(base(), "X", 3, "order-1");
    if (!s1.ok) throw new Error("expected ok");
    const res = release(s1.state, "X", 2, "order-1");
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.state.lines.get("X")).toMatchObject({ onHand: 50, reserved: 1 });
  });

  it("prevents over-release (double restore)", () => {
    const s1 = reserve(base(), "X", 3, "order-1");
    if (!s1.ok) throw new Error("expected ok");
    expect(() => release(s1.state, "X", 4, "order-1")).toThrow(/only 3 are reserved/);
  });
});

describe("inventory: deduct", () => {
  it("deducts on-hand and reserved together", () => {
    const s1 = reserve(base(), "X", 3, "order-1");
    if (!s1.ok) throw new Error("expected ok");
    const res = deduct(s1.state, "X", 3, "order-1");
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.state.lines.get("X")).toMatchObject({ onHand: 47, reserved: 0 });
  });

  it("cannot deduct more than reserved", () => {
    expect(() => deduct(base(), "X", 1)).toThrow(/only 0 are reserved/);
  });

  it("cannot deduct when on-hand is insufficient", () => {
    const s = createState([{ sku: "X", onHand: 1, reserved: 3 }]);
    expect(() => deduct(s, "X", 2)).toThrow(/only 1 on hand/);
  });
});

describe("inventory: restock and adjust", () => {
  it("restocks on-hand", () => {
    const res = restock(base(), "X", 10, "receipt-1");
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.state.lines.get("X")!.onHand).toBe(60);
  });

  it("adjusts positively and negatively", () => {
    const up = adjust(base(), "X", 5);
    if (!up.ok) throw new Error("expected ok");
    expect(up.state.lines.get("X")!.onHand).toBe(55);

    const down = adjust(up.state, "X", -7);
    if (!down.ok) throw new Error("expected ok");
    expect(down.state.lines.get("X")!.onHand).toBe(48);
  });

  it("prevents negative on-hand via adjustment", () => {
    expect(() => adjust(base(), "X", -100)).toThrow(/negative/);
  });
});
