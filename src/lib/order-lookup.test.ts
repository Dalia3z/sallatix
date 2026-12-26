import { describe, expect, it, beforeEach } from "vitest";
import {
  __resetOrderLookupLimits,
  checkOrderLookup,
  normalizeReference,
  orderMatchesEmail,
  recordOrderLookupFailure,
  sameEmail,
} from "./order-lookup";

const guest = { contactEmail: "Yassine@Example.com", buyer: null };
const accountOrder = { contactEmail: null, buyer: { email: "sara@example.com" } };

describe("normalizeReference", () => {
  it("accepts what a buyer pastes out of an e-mail", () => {
    expect(normalizeReference("  ord-1a2b3c4d ")).toBe("ORD-1A2B3C4D");
    expect(normalizeReference("ORD - 1A2B3C4D")).toBe("ORD-1A2B3C4D");
  });
});

describe("sameEmail", () => {
  it("ignores case and surrounding spaces", () => {
    expect(sameEmail("Yassine@Example.com ", " yassine@example.COM")).toBe(true);
    expect(sameEmail("yassine@example.com", "yassine@example.co")).toBe(false);
  });
});

describe("orderMatchesEmail", () => {
  it("matches a guest on the address they ordered with", () => {
    expect(orderMatchesEmail(guest, "yassine@example.com")).toBe(true);
  });

  it("matches an account order on the account address", () => {
    expect(orderMatchesEmail(accountOrder, "SARA@example.com")).toBe(true);
  });

  it("answers no for a wrong address, and for no order at all", () => {
    expect(orderMatchesEmail(guest, "someone@example.com")).toBe(false);
    expect(orderMatchesEmail(accountOrder, "someone@example.com")).toBe(false);
    expect(orderMatchesEmail(null, "yassine@example.com")).toBe(false);
  });

  it("never matches an order that has no address at all", () => {
    expect(orderMatchesEmail({ contactEmail: null, buyer: null }, "")).toBe(false);
    expect(orderMatchesEmail({ contactEmail: null, buyer: null }, "x@example.com")).toBe(false);
  });
});

describe("attempt limits", () => {
  beforeEach(() => __resetOrderLookupLimits());

  it("allows ten failures per address, then blocks", () => {
    const t0 = 1_700_000_000_000;
    for (let i = 0; i < 10; i += 1) {
      expect(checkOrderLookup(`ORD-${i}`, "1.2.3.4", t0).allowed).toBe(true);
      recordOrderLookupFailure(`ORD-${i}`, "1.2.3.4", t0);
    }
    const blocked = checkOrderLookup("ORD-999", "1.2.3.4", t0 + 1000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    // Another address is unaffected.
    expect(checkOrderLookup("ORD-999", "5.6.7.8", t0 + 1000).allowed).toBe(true);
  });

  it("blocks a single reference after five failures", () => {
    const t0 = 1_700_000_000_000;
    for (let i = 0; i < 5; i += 1) {
      recordOrderLookupFailure("ORD-ABCD1234", `ip-${i}`, t0);
    }
    expect(checkOrderLookup("ORD-ABCD1234", "new-ip", t0 + 1000).allowed).toBe(false);
    expect(checkOrderLookup("ORD-FFFF0000", "new-ip", t0 + 1000).allowed).toBe(true);
  });

  it("frees the address again once the window passes", () => {
    const t0 = 1_700_000_000_000;
    for (let i = 0; i < 12; i += 1) recordOrderLookupFailure(`ORD-${i}`, "1.2.3.4", t0);
    expect(checkOrderLookup("ORD-0000", "1.2.3.4", t0 + 60_000).allowed).toBe(false);
    expect(checkOrderLookup("ORD-0000", "1.2.3.4", t0 + 11 * 60_000).allowed).toBe(true);
  });

  it("does not count a successful lookup against anyone", () => {
    const t0 = 1_700_000_000_000;
    for (let i = 0; i < 20; i += 1) {
      expect(checkOrderLookup("ORD-1A2B3C4D", "9.9.9.9", t0).allowed).toBe(true);
    }
  });
});
