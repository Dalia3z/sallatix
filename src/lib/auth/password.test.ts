import { describe, expect, it } from "vitest";
import { hashPassword, passwordIssues, verifyPassword } from "./password";

describe("password hashing", () => {
  it("hashes and verifies a correct password", async () => {
    const hash = await hashPassword("correct-horse-123");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(await verifyPassword("correct-horse-123", hash)).toBe(true);
  });

  it("rejects a wrong password", async () => {
    const hash = await hashPassword("correct-horse-123");
    expect(await verifyPassword("wrong-password-999", hash)).toBe(false);
  });

  it("produces distinct hashes for the same password (unique salt)", async () => {
    const a = await hashPassword("same-password-1");
    const b = await hashPassword("same-password-1");
    expect(a).not.toBe(b);
    expect(await verifyPassword("same-password-1", a)).toBe(true);
    expect(await verifyPassword("same-password-1", b)).toBe(true);
  });

  it("rejects malformed or empty stored hashes", async () => {
    expect(await verifyPassword("whatever-123", "")).toBe(false);
    expect(await verifyPassword("whatever-123", "plaintext")).toBe(false);
    expect(await verifyPassword("whatever-123", "scrypt$only-three")).toBe(false);
    expect(await verifyPassword("whatever-123", "md5$abc$def$ghi")).toBe(false);
  });
});

describe("passwordIssues", () => {
  it("accepts a strong password", () => {
    expect(passwordIssues("Str0ng-Enough-12")).toEqual([]);
  });

  it("flags short, letter-less, and digit-less passwords", () => {
    const short = passwordIssues("short1");
    expect(short).toContain("at least 12 characters");

    const noLetter = passwordIssues("123456789012");
    expect(noLetter).toContain("at least one letter");

    const noDigit = passwordIssues("abcdefghijkl");
    expect(noDigit).toContain("at least one digit");
  });
});
