import { describe, expect, it } from "vitest";
import { hasActiveSale, resolveUnitPriceMinor } from "./price";

describe("resolveUnitPriceMinor", () => {
  it("uses the regular price when there is no sale", () => {
    expect(resolveUnitPriceMinor({ priceMinor: 12000, salePriceMinor: null })).toBe(12000);
  });

  it("uses the sale price when it is a real discount", () => {
    expect(resolveUnitPriceMinor({ priceMinor: 12000, salePriceMinor: 9000 })).toBe(9000);
  });

  it("ignores a sale price that is not below the regular price", () => {
    expect(resolveUnitPriceMinor({ priceMinor: 12000, salePriceMinor: 12000 })).toBe(12000);
    expect(resolveUnitPriceMinor({ priceMinor: 12000, salePriceMinor: 15000 })).toBe(12000);
  });

  it("ignores a non-positive sale price", () => {
    expect(resolveUnitPriceMinor({ priceMinor: 12000, salePriceMinor: 0 })).toBe(12000);
    expect(resolveUnitPriceMinor({ priceMinor: 12000, salePriceMinor: -100 })).toBe(12000);
  });

  it("lets a variant price win over the product price and its sale price", () => {
    expect(
      resolveUnitPriceMinor({ priceMinor: 12000, salePriceMinor: 9000 }, 14000),
    ).toBe(14000);
  });

  it("falls back to the product price when the variant has no price", () => {
    expect(resolveUnitPriceMinor({ priceMinor: 12000, salePriceMinor: 9000 }, null)).toBe(9000);
  });
});

describe("hasActiveSale", () => {
  it("is true only for a positive sale price below the regular price", () => {
    expect(hasActiveSale({ priceMinor: 12000, salePriceMinor: 9000 })).toBe(true);
    expect(hasActiveSale({ priceMinor: 12000, salePriceMinor: null })).toBe(false);
    expect(hasActiveSale({ priceMinor: 12000, salePriceMinor: 12000 })).toBe(false);
    expect(hasActiveSale({ priceMinor: 12000, salePriceMinor: 0 })).toBe(false);
  });
});
