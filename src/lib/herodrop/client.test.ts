import { describe, expect, it } from "vitest";
import { normalizeCityName, readHerodropAnswer, readHerodropOrderNumber } from "./client";

describe("readHerodropAnswer", () => {
  it("reads a created order and its HD number", () => {
    const answer = readHerodropAnswer(201, { success: true, order_number: "HD-1234ABCD" });
    expect(answer).toEqual({ kind: "created", orderNumber: "HD-1234ABCD" });
  });

  it("treats a 200 as their duplicate: the order is already there", () => {
    const answer = readHerodropAnswer(200, { message: "duplicate", order_number: "HD-1234ABCD" });
    expect(answer.kind).toBe("duplicate");
    expect(answer.kind === "duplicate" && answer.orderNumber).toBe("HD-1234ABCD");
  });

  it("says the token is the problem on a 401", () => {
    const answer = readHerodropAnswer(401, {});
    expect(answer.kind === "error" && answer.code).toBe("unauthorized");
  });

  it("surfaces their own reason on a 422", () => {
    const answer = readHerodropAnswer(422, { errors: { city: ["The city field is required."] } });
    expect(answer.kind === "error" && answer.message).toBe("The city field is required.");
  });

  it("does not invent a reason on a 422 that carries none", () => {
    const answer = readHerodropAnswer(422, null);
    expect(answer.kind === "error" && answer.message).toContain("name, a phone and a city");
  });

  it("keeps the retry delay on a 429", () => {
    const answer = readHerodropAnswer(429, {}, 30);
    expect(answer.kind === "error" && answer.code).toBe("rate_limited");
    expect(answer.kind === "error" && answer.retryAfterSeconds).toBe(30);
  });
});

describe("readHerodropOrderNumber", () => {
  it("looks inside data as well as at the top level", () => {
    expect(readHerodropOrderNumber({ data: { order_id: "HD-99" } })).toBe("HD-99");
    expect(readHerodropOrderNumber({ order: { number: 42 } })).toBe("42");
    expect(readHerodropOrderNumber({})).toBeNull();
  });
});

describe("normalizeCityName", () => {
  it("matches the buyer's spelling to their table", () => {
    expect(normalizeCityName("Casablanca")).toBe("casablanca");
    expect(normalizeCityName("Témara")).toBe("temara");
    expect(normalizeCityName("  Ait  Melloul ")).toBe("ait melloul");
  });
});
