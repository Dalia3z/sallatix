import { describe, expect, it } from "vitest";
import {
  createSessionPayload,
  generateSessionId,
  signSessionToken,
  verifySessionToken,
} from "./session";

const SECRET = "test-secret-that-is-long-enough-for-hmac-sha256";

describe("session tokens", () => {
  it("signs and verifies a round-trip", () => {
    const payload = createSessionPayload("user-1", generateSessionId(), 3600, 1_000_000_000);
    const token = signSessionToken(payload, SECRET);
    const verified = verifySessionToken(token, SECRET, 1_000_000_000);
    expect(verified).not.toBeNull();
    expect(verified!.sub).toBe("user-1");
    expect(verified!.sid).toBe(payload.sid);
    expect(verified!.exp).toBe(payload.exp);
  });

  it("rejects a tampered payload", () => {
    const payload = createSessionPayload("user-1", generateSessionId(), 3600, 1_000_000_000);
    const token = signSessionToken(payload, SECRET);
    const [, sig] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ ...payload, sub: "user-2" })).toString("base64url");
    expect(verifySessionToken(`${forged}.${sig}`, SECRET, 1_000_000_000)).toBeNull();
  });

  it("rejects a token signed with a different secret", () => {
    const payload = createSessionPayload("user-1", generateSessionId(), 3600, 1_000_000_000);
    const token = signSessionToken(payload, "other-secret-value-1234567890");
    expect(verifySessionToken(token, SECRET, 1_000_000_000)).toBeNull();
  });

  it("rejects an expired token", () => {
    const payload = createSessionPayload("user-1", generateSessionId(), 3600, 1_000_000_000);
    const token = signSessionToken(payload, SECRET);
    const later = (payload.exp + 1) * 1000;
    expect(verifySessionToken(token, SECRET, later)).toBeNull();
  });

  it("rejects malformed tokens", () => {
    expect(verifySessionToken("", SECRET)).toBeNull();
    expect(verifySessionToken("no-dot", SECRET)).toBeNull();
    expect(verifySessionToken("a.b.c", SECRET)).toBeNull();
  });

  it("generates unique session ids", () => {
    const a = generateSessionId();
    const b = generateSessionId();
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThan(16);
  });
});
