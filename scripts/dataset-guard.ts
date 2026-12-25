import type { PrismaClient } from "../src/generated/prisma/client";

/**
 * Shared safety guard for the Sallatix test-dataset scripts.
 *
 * Before any write, both the seed and cleanup scripts call `verifyDevBranch`
 * to prove the connection targets the Neon **dev** branch (never production).
 *
 * Two independent checks:
 *   1. Host check  — the connection host must NOT be the production endpoint.
 *   2. Schema check — the Phase 7A cart tables (`carts`, `cart_items`,
 *      `order_groups`) exist ONLY on dev (production is still at Phase 6C with
 *      38 tables and no cart tables).
 */

const PRODUCTION_HOST_MARKERS = ["young-hat"];
const DEV_ONLY_TABLES = ["carts", "cart_items", "order_groups"];

export function connectionHost(): string {
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "";
  return url.split("@").pop()?.split("/")[0] ?? "";
}

export async function verifyDevBranch(prisma: PrismaClient): Promise<string> {
  const host = connectionHost();

  if (PRODUCTION_HOST_MARKERS.some((m) => host.includes(m))) {
    throw new Error(
      `Refusing to run: connection host "${host}" matches the PRODUCTION endpoint.`,
    );
  }

  const rows = await prisma.$queryRaw<Array<{ table_name: string }>>`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name IN ('carts','cart_items','order_groups')
  `;
  const present = rows.map((r) => r.table_name).sort();
  const missing = DEV_ONLY_TABLES.filter((t) => !present.includes(t));
  if (missing.length > 0) {
    throw new Error(
      `Refusing to run: not the dev branch (missing dev-only tables: ${missing.join(", ")}).`,
    );
  }

  const [meta] = await prisma.$queryRaw<
    Array<{ db_name: string; db_user: string }>
  >`SELECT current_database() AS db_name, current_user AS db_user`;

  const [tables] = await prisma.$queryRaw<
    Array<{ public_table_count: number }>
  >`
    SELECT count(*)::int AS public_table_count
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
  `;

  console.log(
    `[guard] VERIFIED dev branch — host=${host} db=${meta?.db_name} user=${meta?.db_user} publicTables=${tables?.public_table_count} devOnlyTablesPresent=${present.join(",")}`,
  );
  return host;
}
