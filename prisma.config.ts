import { defineConfig } from "prisma/config";

/**
 * Prisma CLI configuration.
 *
 * Prisma 7 moved connection details out of schema.prisma: the CLI reads the
 * migration connection from here. The application does not use this file - the
 * runtime connection string is passed to the pg adapter in src/lib/db.ts.
 *
 * `prisma generate` runs in the build and needs no connection, so a missing
 * DATABASE_URL must not fail the build; it falls back to an empty string and
 * only a command that actually connects will complain.
 */
export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: process.env.DATABASE_URL ?? "",
  },
});
