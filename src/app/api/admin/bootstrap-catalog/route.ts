import { randomUUID, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  PENDING_MIGRATION,
  migrationChecksum,
} from "@/lib/admin/pending-migration";
import catalogJson from "../../../../../catalog/products.json";
import {
  cleanupTestDataset,
  countTestDataset,
} from "../../../../../scripts/cleanup-test-dataset";
import {
  importCatalogData,
  type CatalogFile,
} from "../../../../../scripts/import-products";

/**
 * ONE-SHOT CATALOGUE BOOTSTRAP.
 *
 * Runs inside the deployment, where the database URL already exists, because the
 * owner has a phone and no terminal:
 *   1. applies the one pending migration (guest checkout) if it is missing,
 *   2. imports the seven real products,
 *   3. deletes the TEST dataset, but only if the import left something to sell.
 *
 * DISPOSABLE: guarded by one hardcoded token, meant to be called once and then
 * deleted from the codebase together with lib/admin/pending-migration.ts.
 *
 * POST only. Header: x-bootstrap-token. Compared in constant time.
 */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 300;

const BOOTSTRAP_TOKEN = "c3d4ee79a776381126eaf9548276f4fb07a056e04d500ca3384bc7ef880900c9";

const catalog = catalogJson as unknown as CatalogFile;

function tokenMatches(provided: string): boolean {
  const given = Buffer.from(provided, "utf8");
  const expected = Buffer.from(BOOTSTRAP_TOKEN, "utf8");
  if (given.length !== expected.length) return false;
  return timingSafeEqual(given, expected);
}

async function columnExists(table: string, column: string): Promise<boolean> {
  const rows = await prisma.$queryRaw<Array<{ column_name: string }>>`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = ${table}
      AND column_name = ${column}
  `;
  return rows.length > 0;
}

async function prismaMigrationsTableExists(): Promise<boolean> {
  const rows = await prisma.$queryRaw<Array<{ table_name: string }>>`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = '_prisma_migrations'
  `;
  return rows.length > 0;
}

async function migrationRecorded(name: string): Promise<boolean> {
  const rows = await prisma.$queryRaw<Array<{ migration_name: string }>>`
    SELECT migration_name
    FROM _prisma_migrations
    WHERE migration_name = ${name}
      AND finished_at IS NOT NULL
      AND rolled_back_at IS NULL
  `;
  return rows.length > 0;
}

/**
 * Split a migration file into statements on ";" and drop chunks that hold only
 * comments. The migration has no semicolons inside literals, so this is exact
 * for it; anything more clever would be guessing.
 */
function splitStatements(sql: string): string[] {
  return sql
    .split(";")
    .map((chunk) => chunk.trim())
    .filter((chunk) => {
      const body = chunk
        .split("\n")
        .filter((line) => !line.trim().startsWith("--"))
        .join("\n")
        .trim();
      return body.length > 0;
    });
}

interface MigrationOutcome {
  status: "already-applied" | "recorded-but-column-missing" | "applied";
  name: string;
  statements: number;
  checksum: string;
}

class MigrationError extends Error {
  readonly statementIndex: number;
  readonly statement: string;
  constructor(message: string, statementIndex: number, statement: string) {
    super(message);
    this.name = "MigrationError";
    this.statementIndex = statementIndex;
    this.statement = statement;
  }
}

async function applyPendingMigration(): Promise<MigrationOutcome> {
  const name = PENDING_MIGRATION.name;
  const sql = PENDING_MIGRATION.sql;
  const checksum = migrationChecksum(sql);
  const statements = splitStatements(sql);

  // Already applied? Either the schema says so, or Prisma already recorded it.
  if (await columnExists("orders", "contactEmail")) {
    return { status: "already-applied", name, statements: 0, checksum };
  }
  if (await migrationRecorded(name)) {
    return { status: "recorded-but-column-missing", name, statements: 0, checksum };
  }

  // One transaction for the DDL and the _prisma_migrations row, so a failure
  // leaves the database exactly as it was.
  await prisma.$transaction(
    async (tx) => {
      for (let i = 0; i < statements.length; i += 1) {
        const statement = statements[i]!;
        try {
          await tx.$executeRawUnsafe(statement);
        } catch (err) {
          throw new MigrationError(
            err instanceof Error ? err.message : "statement failed",
            i + 1,
            statement,
          );
        }
      }

      const now = new Date();
      try {
        await tx.$executeRawUnsafe(
          `INSERT INTO _prisma_migrations
             (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count)
           VALUES ($1, $2, $3, $4, $5, NULL, $6, $7)`,
          randomUUID(),
          checksum,
          now,
          name,
          null,
          now,
          1,
        );
      } catch (err) {
        throw new MigrationError(
          `the migration ran but recording it in _prisma_migrations failed: ${
            err instanceof Error ? err.message : "unknown"
          }`,
          0,
          "INSERT INTO _prisma_migrations",
        );
      }
    },
    { maxWait: 20000, timeout: 120000 },
  );

  return { status: "applied", name, statements: statements.length, checksum };
}

export async function POST(request: Request) {
  if (!tokenMatches(request.headers.get("x-bootstrap-token") ?? "")) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  // 1. Migration. Stop rather than half-migrate.
  if (!(await prismaMigrationsTableExists())) {
    return NextResponse.json(
      {
        ok: false,
        stage: "migration",
        error:
          "_prisma_migrations does not exist in this database, so this route will " +
          "not create it. Apply the schema with `npx prisma migrate deploy` first.",
      },
      { status: 409 },
    );
  }

  let migration: MigrationOutcome;
  try {
    migration = await applyPendingMigration();
  } catch (err) {
    if (err instanceof MigrationError) {
      return NextResponse.json(
        {
          ok: false,
          stage: "migration",
          error: err.message,
          failingStatement: err.statement,
          failingStatementIndex: err.statementIndex,
          note: "Rolled back: the database is unchanged.",
        },
        { status: 500 },
      );
    }
    return NextResponse.json(
      {
        ok: false,
        stage: "migration",
        error: err instanceof Error ? err.message : "migration failed",
      },
      { status: 500 },
    );
  }

  if (migration.status === "recorded-but-column-missing") {
    return NextResponse.json(
      {
        ok: false,
        stage: "migration",
        migration,
        error:
          "Prisma records this migration as applied but orders.contactEmail is " +
          "missing. Refusing to guess: the schema and the migration history disagree.",
      },
      { status: 409 },
    );
  }

  const schemaCheck = {
    ordersContactEmail: await columnExists("orders", "contactEmail"),
    addressesUserIdNullable: await columnExists("addresses", "userId"),
  };
  if (!schemaCheck.ordersContactEmail) {
    return NextResponse.json(
      { ok: false, stage: "migration", migration, schemaCheck, error: "Migration did not take effect." },
      { status: 500 },
    );
  }

  // 2. Idempotency.
  const slugs = catalog.products.map((product) => product.slug);
  const before = await countTestDataset(prisma);
  const present = await prisma.product.count({ where: { slug: { in: slugs } } });

  if (
    before.products === 0 &&
    before.merchants === 0 &&
    before.categories === 0 &&
    present === slugs.length
  ) {
    const purchasable = await prisma.product.count({
      where: { status: "PUBLISHED", moderationStatus: "APPROVED" },
    });
    return NextResponse.json({
      ok: true,
      alreadyApplied: true,
      migration,
      schemaCheck,
      catalogueProductsPresent: present,
      purchasableProducts: purchasable,
      testDatasetBefore: before,
    });
  }

  // 3. Import first, so the store is never empty.
  let imported;
  try {
    imported = await importCatalogData(prisma, catalog);
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        stage: "import",
        migration,
        schemaCheck,
        testDatasetBefore: before,
        error: err instanceof Error ? err.message : "import failed",
      },
      { status: 500 },
    );
  }

  const purchasableAfterImport = await prisma.product.count({
    where: { status: "PUBLISHED", moderationStatus: "APPROVED" },
  });

  // 4. Never leave the store empty.
  if (purchasableAfterImport === 0) {
    return NextResponse.json(
      {
        ok: false,
        stage: "cleanup-refused",
        migration,
        schemaCheck,
        imported,
        purchasableProducts: 0,
        error:
          "The import left no purchasable product. The TEST dataset was NOT deleted.",
      },
      { status: 500 },
    );
  }

  // 5. Cleanup, confirmed by this route's token.
  let cleaned;
  try {
    cleaned = await cleanupTestDataset(prisma, {
      allowProduction: true,
      confirmed: true,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        stage: "cleanup",
        migration,
        schemaCheck,
        imported,
        error: err instanceof Error ? err.message : "cleanup failed",
      },
      { status: 500 },
    );
  }

  const after = await countTestDataset(prisma);
  const purchasable = await prisma.product.count({
    where: { status: "PUBLISHED", moderationStatus: "APPROVED" },
  });

  return NextResponse.json({
    ok: true,
    alreadyApplied: false,
    migration,
    schemaCheck,
    imported,
    cleanup: cleaned,
    testDatasetBefore: before,
    testDatasetAfter: after,
    purchasableProducts: purchasable,
    remainingTestMarkers: Object.values(after).some((n) => n > 0),
  });
}

export async function GET() {
  return NextResponse.json({ error: "POST only" }, { status: 405 });
}
