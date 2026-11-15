import { PrismaClient } from "@prisma/client";

/**
 * Prisma client singleton (avoids exhausting connections in dev hot-reload).
 *
 * The Prisma Client reads DATABASE_URL lazily on first use, so this module is
 * safe to import during `next build` (page-data collection) even when runtime
 * environment variables are absent from the build environment. Environment
 * validation lives in src/lib/env.ts and is invoked at the session-issuance
 * boundary (see src/lib/auth/session-cookie.ts).
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
