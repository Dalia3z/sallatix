import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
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
 * Runs the same import and the same TEST-dataset cleanup as
 * scripts/replace-catalog.ts, from inside the deployment, where the database URL
 * already exists. Built for an owner who cannot open a terminal.
 *
 * DISPOSABLE: guarded by a single hardcoded token, meant to be called once and
 * then deleted from the codebase.
 *
 * POST only. Header: x-bootstrap-token.
 * Nothing happens without the exact token, compared in constant time.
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

async function migrationApplied(): Promise<boolean> {
  const rows = await prisma.$queryRaw<Array<{ column_name: string }>>`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'orders'
      AND column_name = 'contactEmail'
  `;
  return rows.length > 0;
}

export async function POST(request: Request) {
  if (!tokenMatches(request.headers.get("x-bootstrap-token") ?? "")) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  // 1. Migration state. Guest checkout needs columns this route's own code
  //    writes to; half-migrating a live store is worse than stopping.
  let migrated: boolean;
  try {
    migrated = await migrationApplied();
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        stage: "migration-check",
        error: err instanceof Error ? err.message : "database unreachable",
      },
      { status: 500 },
    );
  }
  if (!migrated) {
    return NextResponse.json(
      {
        ok: false,
        stage: "migration",
        migrationApplied: false,
        error:
          "The guest-checkout migration is not applied (orders.contactEmail is missing). " +
          "Run  against this database, then call this route again.",
      },
      { status: 409 },
    );
  }

  const slugs = catalog.products.map((product) => product.slug);
  const before = await countTestDataset(prisma);
  const present = await prisma.product.count({ where: { slug: { in: slugs } } });

  // 2. Idempotency: nothing TEST-marked left and every catalogue product already
  //    present means the work is done. Report it, change nothing.
  if (before.products === 0 && before.merchants === 0 && before.categories === 0 && present === slugs.length) {
    const purchasable = await prisma.product.count({
      where: { status: "PUBLISHED", moderationStatus: "APPROVED" },
    });
    return NextResponse.json({
      ok: true,
      alreadyApplied: true,
      migrationApplied: true,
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
        migrationApplied: true,
        testDatasetBefore: before,
        error: err instanceof Error ? err.message : "import failed",
      },
      { status: 500 },
    );
  }

  const purchasableAfterImport = await prisma.product.count({
    where: { status: "PUBLISHED", moderationStatus: "APPROVED" },
  });

  // 4. Refuse to delete the TEST data if the import left nothing to sell.
  if (purchasableAfterImport === 0) {
    return NextResponse.json(
      {
        ok: false,
        stage: "cleanup-refused",
        migrationApplied: true,
        imported,
        purchasableProducts: 0,
        error:
          "The import left no purchasable product. The TEST dataset was NOT deleted, so the store is not empty.",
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
        migrationApplied: true,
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
    migrationApplied: true,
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
