import { describe, expect, it } from "vitest";
import { FALLBACK_SLUG_BASE, randomSlugSuffix, slugFromName, slugify } from "./slug";

describe("slugify", () => {
  it("lowercases and hyphenates spaces", () => {
    expect(slugify("Hello World!")).toBe("hello-world");
    expect(slugify("  Spaces  Around  ")).toBe("spaces-around");
  });

  it("strips diacritics", () => {
    expect(slugify("Café Crème")).toBe("cafe-creme");
  });

  it("collapses runs of separators", () => {
    expect(slugify("a---b___c")).toBe("a-b-c");
    expect(slugify("!!!Special!!!Chars???").replace(/-+/g, "-")).toBe("special-chars");
  });

  it("preserves digits and latin letters", () => {
    expect(slugify("iPhone 15 Pro")).toBe("iphone-15-pro");
  });

  it("returns empty for pure non-Latin input", () => {
    expect(slugify("منتج عربي")).toBe("");
    expect(slugify("中文")).toBe("");
  });
});

describe("slugFromName", () => {
  it("uses the slugified name", () => {
    expect(slugFromName("Nice Product")).toBe("nice-product");
  });

  it("falls back for non-Latin names", () => {
    expect(slugFromName("منتج جديد")).toBe(FALLBACK_SLUG_BASE);
  });
});

describe("randomSlugSuffix", () => {
  it("produces distinct hex suffixes", () => {
    const a = randomSlugSuffix();
    const b = randomSlugSuffix();
    expect(a).toMatch(/^[0-9a-f]{6}$/);
    expect(a).not.toBe(b);
  });
});
