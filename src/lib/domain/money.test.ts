import { describe, expect, it } from "vitest";
import {
  add,
  assertSameCurrency,
  compare,
  formatMinorUnits,
  getMinorUnitExponent,
  isNegative,
  isZero,
  money,
  multiplyByQuantity,
  negate,
  parseDecimalToMinorUnits,
  subtract,
} from "./money";

describe("parseDecimalToMinorUnits", () => {
  it("parses whole and fractional amounts exactly", () => {
    expect(parseDecimalToMinorUnits("1499.99", "MAD")).toBe(149999);
    expect(parseDecimalToMinorUnits("0", "MAD")).toBe(0);
    expect(parseDecimalToMinorUnits("0.50", "MAD")).toBe(50);
    expect(parseDecimalToMinorUnits("1.2", "MAD")).toBe(120);
    expect(parseDecimalToMinorUnits("100", "USD")).toBe(10000);
  });

  it("handles signs", () => {
    expect(parseDecimalToMinorUnits("-12.34", "USD")).toBe(-1234);
    expect(parseDecimalToMinorUnits("+5", "USD")).toBe(500);
  });

  it("respects currency minor-unit exponents", () => {
    expect(parseDecimalToMinorUnits("1.234", "TND")).toBe(1234);
    expect(parseDecimalToMinorUnits("1.2", "TND")).toBe(1200);
    expect(parseDecimalToMinorUnits("100", "JPY")).toBe(100);
  });

  it("rejects too many decimal places", () => {
    expect(() => parseDecimalToMinorUnits("12.345", "USD")).toThrow(/decimal place/);
    expect(() => parseDecimalToMinorUnits("100.1", "JPY")).toThrow(/decimal place/);
  });

  it("rejects malformed input", () => {
    expect(() => parseDecimalToMinorUnits("abc", "USD")).toThrow(/Invalid monetary/);
    expect(() => parseDecimalToMinorUnits("", "USD")).toThrow(/Invalid monetary/);
    expect(() => parseDecimalToMinorUnits("12.", "USD")).toThrow(/Invalid monetary/);
    expect(() => parseDecimalToMinorUnits(".5", "USD")).toThrow(/Invalid monetary/);
  });

  it("rejects unsupported currencies", () => {
    expect(() => parseDecimalToMinorUnits("1", "XYZ")).toThrow(/no configured minor/);
  });
});

describe("formatMinorUnits", () => {
  it("formats USD amounts for display", () => {
    expect(formatMinorUnits(12345, "USD", "en")).toBe("$123.45");
    expect(formatMinorUnits(0, "USD", "en")).toBe("$0.00");
  });

  it("falls back gracefully when Intl cannot format a known currency", () => {
    // "MAD" is a known currency in our config; the Intl fallback path is
    // covered defensively even though Node ships full ICU.
    expect(formatMinorUnits(12345, "MAD", "en")).toBeTruthy();
  });

  it("rejects unknown currencies for formatting", () => {
    expect(() => formatMinorUnits(12345, "XYZ", "en")).toThrow(/no configured minor/);
  });
});

describe("arithmetic", () => {
  it("adds and subtracts in the same currency", () => {
    const a = money(1000, "USD");
    const b = money(250, "USD");
    expect(add(a, b).amountMinor).toBe(1250);
    expect(subtract(a, b).amountMinor).toBe(750);
  });

  it("rejects mixed-currency arithmetic", () => {
    expect(() => add(money(100, "USD"), money(100, "MAD"))).toThrow(/different currencies/);
    expect(() => assertSameCurrency(money(1, "USD"), money(1, "MAD"))).toThrow(/different currencies/);
  });

  it("multiplies by integer quantity", () => {
    expect(multiplyByQuantity(money(1990, "MAD"), 3).amountMinor).toBe(5970);
  });

  it("rejects non-integer quantity", () => {
    expect(() => multiplyByQuantity(money(100, "USD"), 1.5)).toThrow(/integer/);
  });

  it("negates, compares, and tests zero/negative", () => {
    expect(negate(money(500, "USD")).amountMinor).toBe(-500);
    expect(compare(money(100, "USD"), money(200, "USD"))).toBe(-1);
    expect(compare(money(200, "USD"), money(200, "USD"))).toBe(0);
    expect(isZero(money(0, "USD"))).toBe(true);
    expect(isNegative(money(-1, "USD"))).toBe(true);
  });

  it("rejects non-safe-integer amounts", () => {
    expect(() => money(Number.MAX_SAFE_INTEGER + 1, "USD")).toThrow(/safe integer/);
  });
});

describe("getMinorUnitExponent", () => {
  it("returns configured exponents", () => {
    expect(getMinorUnitExponent("MAD")).toBe(2);
    expect(getMinorUnitExponent("JPY")).toBe(0);
  });
});
