import { randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { PENDING_MIGRATION, migrationChecksum } from "@/lib/admin/pending-migration";
import catalogJson from "../../../../../catalog/products.json";
import {
  cleanupTestDataset,
  countTestDataset,
} from "../../../../../scripts/cleanup-test-dataset";
import { importCatalogData, type CatalogFile } from "../../../../../scripts/import-products";

/**
 * ONE-SHOT CATALOGUE BOOTSTRAP. Runs inside the deployment, where the database
 * URL already exists, because the owner has a phone and no terminal.
 *
 *   1. applies the one pending migration (guest checkout) if it is missing,
 *   2. finds or creates the store's merchant,
 *   3. imports the seven real products,
 *   4. deletes the TEST dataset, but only if the import left something to sell.
 *
 * DISPOSABLE: guarded by one hardcoded token, meant to be called once and then
 * deleted from the codebase together with lib/admin/pending-migration.ts.
 * POST only. Header: x-bootstrap-token, compared in constant time.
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
    SELECT column_name FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = ${table} AND column_name = ${column}
  `;
  return rows.length > 0;
}

async function prismaMigrationsTableExists(): Promise<boolean> {
  const rows = await prisma.$queryRaw<Array<{ table_name: string }>>`
    SELECT table_name FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = '_prisma_migrations'
  `;
  return rows.length > 0;
}

async function migrationRecorded(name: string): Promise<boolean> {
  const rows = await prisma.$queryRaw<Array<{ migration_name: string }>>`
    SELECT migration_name FROM _prisma_migrations
    WHERE migration_name = ${name} AND finished_at IS NOT NULL AND rolled_back_at IS NULL
  `;
  return rows.length > 0;
}

/** Split on ";" and drop chunks that hold only comments. */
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
  const { name, sql } = PENDING_MIGRATION;
  const checksum = migrationChecksum(sql);
  const statements = splitStatements(sql);

  if (await columnExists("orders", "contactEmail")) {
    return { status: "already-applied", name, statements: 0, checksum };
  }
  if (await migrationRecorded(name)) {
    return { status: "recorded-but-column-missing", name, statements: 0, checksum };
  }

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

interface MerchantOutcome {
  status: "existing" | "created" | "ambiguous";
  merchantId?: string;
  merchantSlug?: string;
  userId?: string;
  userCreated?: boolean;
  candidates?: Array<{ id: string; email: string; role: string; merchantSlug: string | null }>;
}

/**
 * Find or create the store's merchant. The owner is the single non-test account
 * on the site; with more than one, the route refuses to guess and returns the
 * candidates, and an ownerEmail in the request body settles it.
 */
async function ensureMerchant(ownerEmail: string | null): Promise<MerchantOutcome> {
  const nonTestUsers = await prisma.user.findMany({
    where: { email: { not: { endsWith: "@example.test" } } },
    select: { id: true, email: true, role: true, merchant: { select: { id: true, slug: true } } },
    take: 10,
    orderBy: { createdAt: "asc" },
  });

  const owned = nonTestUsers.find((user) => user.merchant !== null);
  if (owned?.merchant) {
    return {
      status: "existing",
      merchantId: owned.merchant.id,
      merchantSlug: owned.merchant.slug,
      userId: owned.id,
    };
  }

  let ownerId: string | null = null;
  let userCreated = false;

  if (ownerEmail) {
    const byEmail = nonTestUsers.find((user) => user.email === ownerEmail);
    if (byEmail) {
      ownerId = byEmail.id;
    } else {
      const created = await prisma.user.create({
        data: {
          email: ownerEmail,
          name: catalog.merchant.name,
          role: "SELLER",
          status: "ACTIVE",
          passwordHash: await hashPassword(randomBytes(24).toString("base64url")),
        },
        select: { id: true },
      });
      ownerId = created.id;
      userCreated = true;
    }
  } else if (nonTestUsers.length === 1) {
    ownerId = nonTestUsers[0]!.id;
  } else if (nonTestUsers.length > 1) {
    return {
      status: "ambiguous",
      candidates: nonTestUsers.map((user) => ({
        id: user.id,
        email: user.email,
        role: user.role,
        merchantSlug: user.merchant?.slug ?? null,
      })),
    };
  }

  if (!ownerId) {
    return { status: "ambiguous", candidates: [] };
  }

  const merchant = await prisma.merchant.create({
    data: {
      ownerId,
      name: catalog.merchant.name,
      slug: catalog.merchant.slug,
      description: catalog.merchant.description ?? null,
      status: "ACTIVE",
    },
    select: { id: true, slug: true },
  });
  await prisma.merchantSettings.upsert({
    where: { merchantId: merchant.id },
    update: {},
    create: { merchantId: merchant.id, currency: "MAD", serviceArea: ["MA"], codEnabled: true },
  });
  await prisma.user.update({
    where: { id: ownerId },
    data: { role: "SELLER", status: "ACTIVE" },
  });

  return {
    status: "created",
    merchantId: merchant.id,
    merchantSlug: merchant.slug,
    userId: ownerId,
    userCreated,
  };
}


// --- Leftover purge ---------------------------------------------------------

/** Never touched: his real account and his real store. */
const PROTECTED_USER_ID = "cmwi2vvny00002hhwj883p5z0";
const PROTECTED_MERCHANT_ID = "cmwi2vvv600032hhwxcrdc4kw";

interface PurgeCounts {
  orderItems: number;
  orders: number;
  orderGroups: number;
  reviews: number;
  cartItems: number;
  products: number;
  variants: number;
  inventory: number;
  images: number;
  attributes: number;
  merchants: number;
  categories: number;
  users: number;
}

/**
 * Remove everything that is not one of the catalogue's seven products, after a
 * human has read the read-only report and confirmed it is all build artifacts.
 *
 * An order is deleted only when it references at least one non-catalogue product
 * and none of the seven, and it is not the protected owner's. Nothing is deleted
 * by guesswork: anything that fails those tests is reported instead.
 */
async function purgeLeftovers() {
  const catalogueSlugs = catalog.products.map((product) => product.slug);

  const leftovers = await prisma.product.findMany({
    where: { slug: { notIn: catalogueSlugs } },
    select: { id: true, slug: true },
    take: 1000,
  });
  const leftoverIds = leftovers.map((product) => product.id);

  const candidateOrders = leftoverIds.length
    ? await prisma.order.findMany({
        where: {
          items: { some: { productId: { in: leftoverIds } } },
          buyerId: { not: PROTECTED_USER_ID },
        },
        select: {
          id: true,
          groupId: true,
          items: { select: { productId: true } },
        },
        take: 1000,
      })
    : [];

  const catalogueProductIds = await prisma.product.findMany({
    where: { slug: { in: catalogueSlugs } },
    select: { id: true },
  });
  const catalogueIdSet = new Set(catalogueProductIds.map((product) => product.id));

  const deletableOrders = candidateOrders.filter((order) =>
    order.items.every((item) => !catalogueIdSet.has(item.productId)),
  );
  const keptOrders = candidateOrders.length - deletableOrders.length;
  const orderIds = deletableOrders.map((order) => order.id);
  const groupIds = [...new Set(deletableOrders.map((order) => order.groupId).filter(Boolean))] as string[];

  const counts: PurgeCounts = {
    orderItems: 0,
    orders: 0,
    orderGroups: 0,
    reviews: 0,
    cartItems: 0,
    products: 0,
    variants: 0,
    inventory: 0,
    images: 0,
    attributes: 0,
    merchants: 0,
    categories: 0,
    users: 0,
  };

  await prisma.$transaction(
    async (tx) => {
      const orderFilter = { in: orderIds };

      counts.orderItems = (await tx.orderItem.deleteMany({ where: { orderId: orderFilter } })).count;
      counts.reviews = (
        await tx.review.deleteMany({
          where: { OR: [{ orderId: orderFilter }, { productId: { in: leftoverIds } }] },
        })
      ).count;
      counts.cartItems = (
        await tx.cartItem.deleteMany({ where: { productId: { in: leftoverIds } } })
      ).count;
      counts.orders = (await tx.order.deleteMany({ where: { id: orderFilter } })).count;

      for (const groupId of groupIds) {
        const remaining = await tx.order.count({ where: { groupId } });
        if (remaining === 0) {
          counts.orderGroups += (await tx.orderGroup.deleteMany({ where: { id: groupId } })).count;
        }
      }

      counts.variants = (
        await tx.productVariant.deleteMany({ where: { productId: { in: leftoverIds } } })
      ).count;
      counts.inventory = (
        await tx.inventoryItem.deleteMany({ where: { productId: { in: leftoverIds } } })
      ).count;
      counts.images = (
        await tx.productImage.deleteMany({ where: { productId: { in: leftoverIds } } })
      ).count;
      counts.attributes = (
        await tx.productAttribute.deleteMany({ where: { productId: { in: leftoverIds } } })
      ).count;
      counts.products = (
        await tx.product.deleteMany({ where: { id: { in: leftoverIds } } })
      ).count;

      counts.merchants = (
        await tx.merchant.deleteMany({
          where: { id: { not: PROTECTED_MERCHANT_ID }, products: { none: {} } },
        })
      ).count;
      counts.categories = (
        await tx.category.deleteMany({ where: { products: { none: {} } } })
      ).count;
      counts.users = (
        await tx.user.deleteMany({
          where: {
            AND: [
              { email: { endsWith: "@example.test" } },
              { id: { not: PROTECTED_USER_ID } },
              { merchant: { is: null } },
              { orders: { none: {} } },
              { orderGroups: { none: {} } },
            ],
          },
        })
      ).count;
    },
    { maxWait: 20000, timeout: 120000 },
  );

  const [products, merchants, categories, users, orders, purchasable, testLeft] =
    await Promise.all([
      prisma.product.count(),
      prisma.merchant.count(),
      prisma.category.count(),
      prisma.user.count(),
      prisma.order.count(),
      prisma.product.count({ where: { status: "PUBLISHED", moderationStatus: "APPROVED" } }),
      countTestDataset(prisma),
    ]);

  return {
    counts,
    keptOrdersWithCatalogueItems: keptOrders,
    leftoversConsidered: leftoverIds.length,
    finalState: {
      products,
      merchants,
      categories,
      users,
      orders,
      purchasableProducts: purchasable,
      remainingTestMarkers: Object.values(testLeft).some((n) => n > 0),
      testDataset: testLeft,
    },
  };
}

export async function POST(request: Request) {
  if (!tokenMatches(request.headers.get("x-bootstrap-token") ?? "")) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let bodyPurge = false;
  try {
    const body = (await request.clone().json()) as { purgeLeftovers?: unknown };
    bodyPurge = body?.purgeLeftovers === true;
  } catch {
    // No body: the bootstrap path.
  }

  if (bodyPurge) {
    try {
      const result = await purgeLeftovers();
      return NextResponse.json({ ok: true, purged: true, ...result });
    } catch (err) {
      return NextResponse.json(
        {
          ok: false,
          stage: "purge",
          error: err instanceof Error ? err.message : "purge failed",
          note: "The transaction rolled back: nothing was deleted.",
        },
        { status: 500 },
      );
    }
  }

  // 1. Migration.
  if (!(await prismaMigrationsTableExists())) {
    return NextResponse.json(
      {
        ok: false,
        stage: "migration",
        error:
          "_prisma_migrations does not exist in this database, so this route will not " +
          "create it. Apply the schema with `npx prisma migrate deploy` first.",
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
          "Prisma records this migration as applied but orders.contactEmail is missing. " +
          "Refusing to guess: the schema and the migration history disagree.",
      },
      { status: 409 },
    );
  }

  const schemaCheck = {
    ordersContactEmail: await columnExists("orders", "contactEmail"),
    addressesUserId: await columnExists("addresses", "userId"),
  };
  if (!schemaCheck.ordersContactEmail) {
    return NextResponse.json(
      { ok: false, stage: "migration", migration, schemaCheck, error: "Migration did not take effect." },
      { status: 500 },
    );
  }

  // 2. Merchant.
  let ownerEmailFromBody: string | null = null;
  try {
    const body = (await request.clone().json()) as { ownerEmail?: unknown };
    if (typeof body?.ownerEmail === "string" && body.ownerEmail.includes("@")) {
      ownerEmailFromBody = body.ownerEmail.trim().toLowerCase();
    }
  } catch {
    // No body is the normal case.
  }

  const merchant = await ensureMerchant(ownerEmailFromBody);
  if (merchant.status === "ambiguous") {
    return NextResponse.json(
      {
        ok: false,
        stage: "merchant",
        migration,
        schemaCheck,
        error:
          "No account here can be identified as the store owner. Call again with " +
          '{"ownerEmail":"..."} in the body, or tell me which candidate is the owner.',
        candidates: merchant.candidates,
      },
      { status: 409 },
    );
  }

  // 3. Idempotency.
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
      merchant,
      schemaCheck,
      catalogueProductsPresent: present,
      purchasableProducts: purchasable,
      testDatasetBefore: before,
    });
  }

  // 4. Import first, so the store is never empty.
  let imported;
  try {
    imported = await importCatalogData(prisma, catalog, {
      merchantId: merchant.merchantId,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        stage: "import",
        migration,
        merchant,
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

  // 5. Never leave the store empty.
  if (purchasableAfterImport === 0) {
    return NextResponse.json(
      {
        ok: false,
        stage: "cleanup-refused",
        migration,
        merchant,
        schemaCheck,
        imported,
        purchasableProducts: 0,
        error: "The import left no purchasable product. The TEST dataset was NOT deleted.",
      },
      { status: 500 },
    );
  }

  // 6. Cleanup, confirmed by this route's token.
  let cleaned;
  try {
    cleaned = await cleanupTestDataset(prisma, { allowProduction: true, confirmed: true });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        stage: "cleanup",
        migration,
        merchant,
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
    merchant,
    schemaCheck,
    imported,
    cleanup: cleaned,
    testDatasetBefore: before,
    testDatasetAfter: after,
    purchasableProducts: purchasable,
    remainingTestMarkers: Object.values(after).some((n) => n > 0),
  });
}

/**
 * READ-ONLY REPORT. GET with the same token. Deletes nothing.
 *
 * Lists every product that is not one of the catalogue's, every order that
 * references one of them, and every order that belongs to a non-test buyer, so a
 * human can decide what is a build artifact and what is a customer's order.
 */
export async function GET(request: Request) {
  if (!tokenMatches(request.headers.get("x-bootstrap-token") ?? "")) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const catalogueSlugs = catalog.products.map((product) => product.slug);

  const others = await prisma.product.findMany({
    where: { slug: { notIn: catalogueSlugs } },
    select: {
      id: true,
      name: true,
      slug: true,
      createdAt: true,
      status: true,
      moderationStatus: true,
      priceMinor: true,
      currency: true,
      merchant: { select: { name: true, slug: true, status: true } },
      images: { select: { id: true }, take: 1 },
      inventory: { select: { onHand: true, reserved: true } },
    },
    orderBy: { createdAt: "asc" },
    take: 300,
  });

  const otherIds = others.map((product) => product.id);

  const orderSelect = {
    id: true,
    reference: true,
    createdAt: true,
    status: true,
    paymentState: true,
    totalMinor: true,
    currency: true,
    shippingAddressId: true,
    buyer: { select: { email: true } },
    contactEmail: true,
    shipment: { select: { id: true, state: true } },
    items: { select: { nameSnapshot: true, productId: true, quantity: true } },
  } as const;

  const ordersOnOthers = otherIds.length
    ? await prisma.order.findMany({
        where: { items: { some: { productId: { in: otherIds } } } },
        select: orderSelect,
        orderBy: { createdAt: "asc" },
        take: 300,
      })
    : [];

  const realBuyerOrders = await prisma.order.findMany({
    where: {
      OR: [
        { buyer: { email: { not: { endsWith: "@example.test" } } } },
        {
          AND: [
            { contactEmail: { not: null } },
            { contactEmail: { not: { endsWith: "@example.test" } } },
          ],
        },
      ],
    },
    select: orderSelect,
    orderBy: { createdAt: "asc" },
    take: 300,
  });

  const domainOf = (email: string | null | undefined): string | null => {
    if (!email || !email.includes("@")) return null;
    return email.split("@")[1] ?? null;
  };

  const shapeOrder = (order: (typeof realBuyerOrders)[number]) => ({
    id: order.id,
    reference: order.reference,
    createdAt: order.createdAt,
    status: order.status,
    paymentState: order.paymentState,
    totalMinor: order.totalMinor,
    currency: order.currency,
    buyerEmailDomain: domainOf(order.buyer?.email) ?? domainOf(order.contactEmail),
    buyerIsTestAccount: (order.buyer?.email ?? "").endsWith("@example.test"),
    hasDeliveryAddress: order.shippingAddressId !== null,
    hasShipment: order.shipment !== null,
    shipmentState: order.shipment?.state ?? null,
    items: order.items.map((item) => ({
      name: item.nameSnapshot,
      quantity: item.quantity,
      productId: item.productId,
    })),
  });

  return NextResponse.json({
    ok: true,
    readOnly: true,
    catalogueSlugs,
    productsNotInCatalogue: others.map((product) => ({
      id: product.id,
      name: product.name,
      slug: product.slug,
      merchant: product.merchant.name,
      merchantSlug: product.merchant.slug,
      merchantStatus: product.merchant.status,
      createdAt: product.createdAt,
      hasImages: product.images.length > 0,
      status: product.status,
      moderationStatus: product.moderationStatus,
      purchasable:
        product.status === "PUBLISHED" &&
        product.moderationStatus === "APPROVED" &&
        product.merchant.status === "ACTIVE",
      stock: product.inventory.reduce((sum, row) => sum + (row.onHand - row.reserved), 0),
      priceMinor: product.priceMinor,
      currency: product.currency,
    })),
    ordersReferencingThem: ordersOnOthers.map(shapeOrder),
    ordersOwnedByRealBuyers: realBuyerOrders.map(shapeOrder),
  });
}
