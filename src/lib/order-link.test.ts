import { beforeEach, describe, expect, it } from "vitest";
import {
  createOrderLinkToken,
  orderLinkPath,
  verifyOrderLinkToken,
} from "./order-link";

beforeEach(() => {
  process.env.SESSION_SECRET = "test-secret-that-is-long-enough-for-hmac";
});

describe("order links", () => {
  it("round-trips an order and a group target", () => {
    for (const target of [
      { kind: "order" as const, id: "ord_123" },
      { kind: "group" as const, id: "grp_456" },
    ]) {
      const token = createOrderLinkToken(target);
      expect(token).not.toBeNull();
      expect(verifyOrderLinkToken(token!)).toEqual(target);
    }
  });

  it("rejects a token signed with another secret", () => {
    const token = createOrderLinkToken({ kind: "order", id: "ord_123" })!;
    process.env.SESSION_SECRET = "a-completely-different-secret-value";
    expect(verifyOrderLinkToken(token)).toBeNull();
  });

  it("rejects an edited payload", () => {
    const token = createOrderLinkToken({ kind: "order", id: "ord_123" })!;
    const [encoded, signature] = token.split(".");
    const tampered = Buffer.from("order:ord_999:99999999999999", "utf8").toString("base64url");
    expect(verifyOrderLinkToken(`${tampered}.${signature}`)).toBeNull();
    expect(encoded).not.toBe(tampered);
  });

  it("rejects an expired token", () => {
    const created = Date.now();
    const token = createOrderLinkToken({ kind: "group", id: "grp_1" }, created)!;
    const ninetyOneDays = created + 91 * 86_400_000;
    expect(verifyOrderLinkToken(token, ninetyOneDays)).toBeNull();
  });

  it("rejects junk", () => {
    for (const junk of ["", "nope", "a.b.c", "....", "eyJhIjoxfQ"]) {
      expect(verifyOrderLinkToken(junk)).toBeNull();
    }
  });

  it("returns no link when no secret is configured", () => {
    process.env.SESSION_SECRET = "";
    expect(createOrderLinkToken({ kind: "order", id: "ord_1" })).toBeNull();
    expect(orderLinkPath({ kind: "order", id: "ord_1" })).toBeNull();
  });
});
