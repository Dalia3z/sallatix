import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { resolveDatabaseUrl } from "./env";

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
export function createPrismaClient(connectionString = resolveDatabaseUrl()) {
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set: cannot open a database connection.");
  }
  return new PrismaClient({ adapter: new PrismaPg(poolConfig(connectionString)) });
}

/**
 * Connection pool settings for one function instance.
 *
 * The adapter builds a `pg.Pool` from whatever it is given, and with only a
 * connection string that means the node-postgres defaults: ten connections per
 * instance, no timeout when a connection cannot be made, and no statement
 * timeout at all. The last one is what matters here: the project's functions
 * are allowed 300 seconds, so a query stuck on a cold or unreachable database
 * holds the invocation (and its GB-seconds) for the full five minutes instead
 * of failing and letting the page show its unavailable state.
 *
 * Neon's PgBouncer sits in front of the database, so a small pool per instance
 * is enough and costs the database less. The timeouts are generous enough for a
 * cold start and for the catalogue queries a build runs, and they only ever
 * turn a hang into an error that the callers already handle.
 */
function poolConfig(connectionString: string) {
  return {
    connectionString,
    max: 5,
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: 30_000,
    statement_timeout: 30_000,
    query_timeout: 35_000,
  };
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function instance(): PrismaClient {
  let client = globalForPrisma.prisma;
  if (!client) {
    client = createPrismaClient();
    // Memoised in production too, and that is the point.
    //
    // This used to be kept only outside production, so in a deployment every
    // property read on the proxy below built a fresh client, and with it a
    // fresh connection pool. One request then opened one TLS connection per
    // query and never closed it: a product page issues four queries, so four
    // handshakes to a database in another region, which is where the three
    // seconds of a cold product render went. The dev-only guard exists in the
    // usual Next.js example to survive hot reload; it is the wrong trade in a
    // serverless function, where the module instance is what keeps the pool
    // alive between requests.
    globalForPrisma.prisma = client;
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
