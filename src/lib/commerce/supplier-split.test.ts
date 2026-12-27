import { describe, expect, it } from "vitest";
import { classifyOrder } from "./supplier-push";
import { orderGroupKey } from "./checkout-service";

describe("classifyOrder", () => {
  it("keeps a COD-only order on the COD path", () => {
    expect(classifyOrder([{ codSku: "PRO1", herodropSku: null }])).toBe("COD");
  });

  it("sends a HeroDrop-only order to HeroDrop", () => {
    expect(classifyOrder([{ codSku: null, herodropSku: "A90" }])).toBe("HERODROP");
  });

  it("calls a cart with both suppliers mixed", () => {
    expect(
      classifyOrder([
        { codSku: "PRO1", herodropSku: null },
        { codSku: null, herodropSku: "A90" },
      ]),
    ).toBe("MIXED");
  });
});

describe("orderGroupKey", () => {
  it("splits one seller's cart into one order per supplier", () => {
    const merchant = "cmxzdo2li0000l307etg5nd27";
    expect(orderGroupKey(merchant, "A90")).not.toBe(orderGroupKey(merchant, null));
  });

  it("keeps two products from the same supplier in one order", () => {
    const merchant = "m1";
    expect(orderGroupKey(merchant, "A90")).toBe(orderGroupKey(merchant, "LN808"));
    expect(orderGroupKey(merchant, null)).toBe(orderGroupKey(merchant, null));
  });

  it("still separates two different sellers", () => {
    expect(orderGroupKey("m1", null)).not.toBe(orderGroupKey("m2", null));
  });
});
