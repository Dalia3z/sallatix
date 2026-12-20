import { describe, expect, it } from "vitest";
import {
  STORE_CATEGORIES,
  validateStoreCategories,
} from "./categories";

describe("store catalogue categories", () => {
  it("seeds at least 50 categories", () => {
    expect(STORE_CATEGORIES.length).toBeGreaterThanOrEqual(50);
  });

  it("has unique, well-formed slugs", () => {
    const result = validateStoreCategories();
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it("rejects duplicate and malformed slugs", () => {
    const result = validateStoreCategories([
      { name: "A", slug: "a" },
      { name: "A again", slug: "a" },
      { name: "Bad slug", slug: "Bad_Slug!" },
    ]);
    expect(result.ok).toBe(false);
    expect(result.errors).toContain('Duplicate slug: "a"');
    expect(result.errors).toContain('Invalid slug: "Bad_Slug!"');
  });
});
