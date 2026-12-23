import path from "node:path";
import { defineConfig } from "vitest/config";

/**
 * The database these tests write to. They create users, merchants and products
 * with fixture names ("Cart Store", "@test.local"), so pointing them at a real
 * database leaves behind a store nobody can sign in as. One such run is how the
 * live store ended up owned by a test account, so the guard below refuses to
 * start unless the target is plainly a test database.
 */
const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  "postgresql://sallatix:sallatix@localhost:5432/sallatix_test?schema=public";

function databaseParts(url: string): { name: string; host: string } {
  try {
    const parsed = new URL(url);
    return { name: parsed.pathname.replace(/^\//, ""), host: parsed.hostname };
  } catch {
    return { name: "", host: "" };
  }
}

const target = databaseParts(TEST_DATABASE_URL);
const isLocalHost =
  target.host === "localhost" ||
  target.host === "127.0.0.1" ||
  target.host === "::1";

if (!/test/i.test(target.name) && !isLocalHost) {
  throw new Error(
    `Refusing to run integration tests: TEST_DATABASE_URL points at "${target.name}" on ` +
      `${target.host}, which is not a test database. These tests create fixture users, ` +
      "merchants and products. Point TEST_DATABASE_URL at a database whose name contains " +
      '"test", or at a local one.',
  );
}

/**
 * Database-backed integration test config. Targets an isolated test database
 * (sallatix_test) so tests can never touch development or production data.
 * Migrations must be applied to the test database before running these tests.
 */
export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "./src") },
  },
  test: {
    environment: "node",
    include: ["tests/integration/**/*.test.ts"],
    env: {
      DATABASE_URL: TEST_DATABASE_URL,
      SESSION_SECRET: "integration-test-secret-please-keep-this-long",
      NODE_ENV: "test",
    },
    testTimeout: 30000,
    hookTimeout: 60000,
    fileParallelism: false,
  },
});
