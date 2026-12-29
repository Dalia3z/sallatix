import { describe, expect, it } from "vitest";
import { RATE_LIMITS, retryMinutes, verdictFor, windowStartFor } from "./rate-limit";

const rule = { limit: 5, windowSeconds: 60 };
const NOW = 1_700_000_000_000; // any instant; the tests work from it

describe("rate limit windows", () => {
  it("puts hits inside one window in the same bucket", () => {
    expect(windowStartFor(NOW + 30_000, 60).getTime()).toBe(
      windowStartFor(NOW, 60).getTime(),
    );
  });

  it("opens a new bucket when the window rolls over", () => {
    expect(windowStartFor(NOW + 61_000, 60).getTime()).toBe(
      windowStartFor(NOW, 60).getTime() + 60_000,
    );
  });
});

describe("rate limit verdicts", () => {
  const start = windowStartFor(NOW, 60).getTime();

  it("allows up to the limit, then blocks", () => {
    expect(verdictFor(1, rule, start, NOW).allowed).toBe(true);
    expect(verdictFor(5, rule, start, NOW).allowed).toBe(true);
    const blocked = verdictFor(6, rule, start, NOW);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("says how long the wait is", () => {
    const verdict = verdictFor(6, rule, start, start + 15_000);
    expect(verdict.retryAfterSeconds).toBe(45);
    expect(retryMinutes(verdict)).toBe(1);
  });

  it("keeps one buyer's order far from every order limit", () => {
    const hour = windowStartFor(NOW, 3600).getTime();
    for (const key of ["orderPerIp", "orderPerUser", "orderPerEmail", "orderPerPhone"] as const) {
      expect(verdictFor(1, RATE_LIMITS[key], hour, NOW).allowed).toBe(true);
      expect(verdictFor(2, RATE_LIMITS[key], hour, NOW).allowed).toBe(true);
    }
  });
});
