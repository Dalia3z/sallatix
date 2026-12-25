import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

/**
 * Prisma client for the app.
 *
 * Prisma 7 has no native query engine: the client talks to Postgres through a
 * driver adapter, and the adapter needs the connection string when it is built.
 * The client is therefore created on first use rather than at import, so a
 * `next build` that imports this module without DATABASE_URL in the environment
 * still succeeds, exactly as the old lazy client did.
 *
 * The Proxy keeps `prisma.product.findMany()` and `prisma.$transaction()`
 * working as before: every property access resolves the real client and binds
 * its methods to it.
 */
export function createPrismaClient(connectionString = process.env.DATABASE_URL) {
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set: cannot open a database connection.");
  }
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function instance(): PrismaClient {
  let client = globalForPrisma.prisma;
  if (!client) {
    client = createPrismaClient();
    if (process.env.NODE_ENV !== "production") {
      globalForPrisma.prisma = client;
    }
  }
  return client;
}

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, property) {
    const client = instance() as unknown as Record<string | symbol, unknown>;
    const value = client[property];
    return typeof value === "function" ? value.bind(client) : value;
  },
  set(_target, property, value) {
    (instance() as unknown as Record<string | symbol, unknown>)[property] = value;
    return true;
  },
  has(_target, property) {
    return property in (instance() as unknown as object);
  },
});
