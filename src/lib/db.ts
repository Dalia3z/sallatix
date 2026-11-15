import { PrismaClient } from "@prisma/client";
import { getServerEnv } from "./env";

/**
 * Prisma client singleton (avoids exhausting connections in dev hot-reload).
 *
 * getServerEnv() validates the server environment (DATABASE_URL, etc.) at the
 * Prisma initialization boundary, so a missing/invalid connection string fails
 * with a clear message instead of an opaque Prisma error.
 */
getServerEnv();

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
