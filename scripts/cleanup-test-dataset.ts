import { PrismaClient } from "@prisma/client";
import { verifyDevBranch } from "./dataset-guard";

/**
 * SALLATIX TEST DATASET CLEANUP.
 *
 * Deletes ONLY the records created by scripts/seed-test-dataset.ts, identified
 * by the dataset's markers (reserved `@example.test` emails and `test-`/`TEST-`
 * slug/sku prefixes). It never uses broad deletion criteria and preserves all
 * real users and data.
 *
 * It also re-verifies the target is the Neon dev branch and refuses to run
 * against production.
 *
 * Usage (dev branch env must be active):
 *   npx tsx scripts/cleanup-test-dataset.ts
 */

const prisma = new PrismaClient();

const testProduct = { slug: { startsWith: "test-" } };
const testMerchant = { slug: { startsWith: "test-" } };
const testCategory = { slug: { startsWith: "test-" } };
const testUser = { email: { endsWith: "@example.test" } };

async function main(): Promise<void> {
  await verifyDevBranch(prisma);

  const result = await prisma.$transaction(async (tx) => {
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
    };
  });

  console.log("[cleanup] deleted:", JSON.stringify(result));

  const remaining = {
    products: await prisma.product.count({ where: testProduct }),
    merchants: await prisma.merchant.count({ where: testMerchant }),
    categories: await prisma.category.count({ where: testCategory }),
    users: await prisma.user.count({ where: testUser }),
    variants: await prisma.productVariant.count({ where: { sku: { startsWith: "TEST-" } } }),
  };
  console.log("[cleanup] remaining test-marked records:", JSON.stringify(remaining));

  if (Object.values(remaining).some((n) => n > 0)) {
    console.warn("[cleanup] WARNING: some test-marked records remain — review manually.");
  } else {
    console.log("[cleanup] OK: no test-marked records remain.");
  }
}

main()
  .catch((err) => {
    console.error("[cleanup] failed:", err instanceof Error ? err.message : err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
