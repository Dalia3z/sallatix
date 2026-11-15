import path from "node:path";
import { defineConfig } from "vitest/config";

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
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ??
        "postgresql://sallatix:sallatix@localhost:5432/sallatix_test?schema=public",
      SESSION_SECRET: "integration-test-secret-please-keep-this-long",
      NODE_ENV: "test",
    },
    testTimeout: 30000,
    hookTimeout: 60000,
    fileParallelism: false,
  },
});
