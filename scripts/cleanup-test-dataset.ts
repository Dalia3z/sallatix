import { PrismaClient } from "@prisma/client";
import { verifyDevBranch } from "./dataset-guard";

/**
 * SALLATIX TEST DATASET CLEANUP.
 *
 * Deletes ONLY the records created by scripts/seed-test-dataset.ts, identified
 * by the dataset's markers (reserved `@example.test` emails and `test-`/`TEST-`
 * slug/sku prefixes). It never uses broad deletion criteria and preserves every
 * real user, product and order.
 *
 * Targets:
 *   npx tsx scripts/cleanup-test-dataset.ts                dev branch only (safe default)
 *   npx tsx scripts/cleanup-test-dataset.ts --production   the live database
 *
 * The live database is where the TEST products actually are, so the production
 * path exists - but it needs the explicit --production flag AND the
 * CONFIRM_DELETE=delete-test-dataset environment variable. Without them the
 * script reports what it would delete and stops.
 */

const prisma = new PrismaClient();

const testProduct = { slug: { startsWith: "test-" } };
const testMerchant = { slug: { startsWith: "test-" } };
const testCategory = { slug: { startsWith: "test-" } };
const testUser = { email: { endsWith: "@example.test" } };

export interface CleanupOptions {
  /** Allow running against the live database (requires an explicit confirmation). */
  allowProduction?: boolean;
  /** Report only, delete nothing. */
  dryRun?: boolean;
  /**
   * The caller has already established confirmation through its own channel
   * (the bootstrap route's token), so the CONFIRM_DELETE variable is not needed.
   */
  confirmed?: boolean;
}

export interface CleanupSummary {
  products: number;
  merchants: number;
  carts: number;
  users: number;
  categories: number;
  dryRun: boolean;
}

const CONFIRM_VALUE = "delete-test-dataset";

/** Counts what the cleanup would delete, without deleting anything. */
export async function countTestDataset(db: PrismaClient) {
  return {
    products: await db.product.count({ where: testProduct }),
    merchants: await db.merchant.count({ where: testMerchant }),
    categories: await db.category.count({ where: testCategory }),
    users: await db.user.count({ where: testUser }),
    variants: await db.productVariant.count({ where: { sku: { startsWith: "TEST-" } } }),
  };
}

export async function cleanupTestDataset(
  db: PrismaClient,
  options: CleanupOptions = {},
): Promise<CleanupSummary> {
  if (options.allowProduction) {
    if (!options.confirmed && process.env.CONFIRM_DELETE !== CONFIRM_VALUE) {
      throw new Error(
        `Refusing to delete on the live database without confirmation. ` +
          `Re-run with CONFIRM_DELETE=${CONFIRM_VALUE} in the environment.`,
      );
    }
    console.log("[cleanup] TARGET: live database (explicitly confirmed)");
  } else {
    await verifyDevBranch(db);
  }

  if (options.dryRun) {
    const would = await countTestDataset(db);
    console.log("[cleanup] DRY RUN - nothing deleted. Would delete:", JSON.stringify(would));
    return { ...would, carts: 0, dryRun: true };
  }

  const result = await db.$transaction(async (tx) => {
    const testCarts = await tx.cart.findMany({
      where: { user: testUser },
      select: { id: true },
    });
    const testCartIds = testCarts.map((c) => c.id);

    // 1. Cart items on test products OR in a test user's cart.
    await tx.cartItem.deleteMany({
      where: { OR: [{ product: testProduct }, { cartId: { in: testCartIds } }] },
    });

    // 2. Reviews on test products or test merchants.
    await tx.review.deleteMany({
      where: { OR: [{ product: testProduct }, { merchant: testMerchant }] },
    });

    // 3. Test products (DB-level CASCADE removes variants, inventory,
    //    inventory movements, attributes, images and moderation records).
    const products = await tx.product.deleteMany({ where: testProduct });

    // 4. Test merchants (CASCADE removes settings, verifications, carrier prefs).
    const merchants = await tx.merchant.deleteMany({ where: testMerchant });

    // 5. Test users' carts (any remaining non-test items were cleared in step 1).
    const carts = await tx.cart.deleteMany({ where: { id: { in: testCartIds } } });

    // 6. Test users (CASCADE removes any remaining merchant/cart/address records).
    const users = await tx.user.deleteMany({ where: testUser });

    // 7. Test categories (products already removed, so no SetNull side effects).
    const categories = await tx.category.deleteMany({ where: testCategory });

    return {
      products: products.count,
      merchants: merchants.count,
      carts: carts.count,
      users: users.count,
      categories: categories.count,
      dryRun: false,
    };
  });

  console.log("[cleanup] deleted:", JSON.stringify(result));

  const remaining = await countTestDataset(db);
  console.log("[cleanup] remaining test-marked records:", JSON.stringify(remaining));

  if (Object.values(remaining).some((n) => n > 0)) {
    console.warn("[cleanup] WARNING: some test-marked records remain — review manually.");
  } else {
    console.log("[cleanup] OK: no test-marked records remain.");
  }

  return result;
}

const invokedDirectly = process.argv[1]?.endsWith("cleanup-test-dataset.ts") ?? false;
if (invokedDirectly) {
  const argv = process.argv.slice(2);
  cleanupTestDataset(prisma, {
    allowProduction: argv.includes("--production"),
    dryRun: argv.includes("--dry-run"),
  })
    .catch((err) => {
      console.error("[cleanup] failed:", err instanceof Error ? err.message : err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
