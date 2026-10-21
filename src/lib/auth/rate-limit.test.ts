import { beforeEach, describe, expect, it } from "vitest";
import { __resetRateLimitStore, checkRateLimit } from "./rate-limit";

beforeEach(() => {
  __resetRateLimitStore();
});

describe("rate limiter", () => {
  it("allows up to the attempt limit then blocks", () => {
    for (let i = 0; i < 5; i++) {
      expect(checkRateLimit("k").allowed).toBe(true);
    }
    const blocked = checkRateLimit("k");
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("tracks keys independently", () => {
    for (let i = 0; i < 6; i++) checkRateLimit("a");
    expect(checkRateLimit("b").allowed).toBe(true);
    expect(checkRateLimit("a").allowed).toBe(false);
  });

  it("resets after the window is cleared", () => {
    __resetRateLimitStore();
    expect(checkRateLimit("fresh").allowed).toBe(true);
  });
});
