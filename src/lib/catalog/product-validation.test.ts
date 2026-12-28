import { describe, expect, it } from "vitest";
import { validateProductInput } from "./product-validation";

describe("validateProductInput", () => {
  it("accepts valid input and parses price to minor units", () => {
    const result = validateProductInput({
      name: "Nice Product",
      description:
        "A great product for the kitchen: it chops vegetables in seconds and cleans in the sink.",
      price: "1499.99",
      currency: "MAD",
      publish: false,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.priceMinor).toBe(149999);
    expect(result.data.status).toBe("DRAFT");
    expect(result.data.currency).toBe("MAD");
  });

  it("maps publish to PUBLISHED status", () => {
    const result = validateProductInput({
      name: "Published Product",
      price: "10",
      publish: true,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.status).toBe("PUBLISHED");
  });

  it("rejects empty and short names", () => {
    expect(validateProductInput({ name: "", price: "10", publish: false }).ok).toBe(false);
    expect(validateProductInput({ name: "a", price: "10", publish: false }).ok).toBe(false);
  });

  it("rejects zero, negative, and malformed prices", () => {
    expect(validateProductInput({ name: "Product", price: "0", publish: false }).ok).toBe(false);
    expect(validateProductInput({ name: "Product", price: "-5", publish: false }).ok).toBe(false);
    expect(validateProductInput({ name: "Product", price: "abc", publish: false }).ok).toBe(false);
    expect(validateProductInput({ name: "Product", price: "1.234", currency: "MAD", publish: false }).ok).toBe(false);
  });

  it("rejects unsupported currencies", () => {
    const result = validateProductInput({
      name: "Product",
      price: "10",
      currency: "XYZ",
      publish: false,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.currency).toBeTruthy();
  });

  it("defaults currency to MAD", () => {
    const result = validateProductInput({ name: "Product", price: "10", publish: false });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.currency).toBe("MAD");
  });
});
