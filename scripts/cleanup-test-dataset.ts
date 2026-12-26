import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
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

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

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

export interface CleanupCounts {
  orderItems: number;
  orders: number;
  orderGroups: number;
  payments: number;
  settlements: number;
  shipments: number;
  orderEvents: number;
  disputes: number;
  reviews: number;
  cartItems: number;
  carts: number;
  products: number;
  variants: number;
  inventory: number;
  images: number;
  categories: number;
  merchants: number;
  users: number;
  addresses: number;
}

export interface CleanupReport {
  dryRun: boolean;
  counts: CleanupCounts;
  kept: {
    ordersWithRealItems: number;
    ordersOwnedByRealBuyers: number;
    testProductsStillReferenced: number;
    testMerchantsStillHoldingProducts: number;
    testUsersStillOwningOrders: number;
  };
}

const isTestSlug = (slug: string | null | undefined): boolean =>
  typeof slug === "string" && slug.startsWith("test-");

const isTestEmail = (email: string | null | undefined): boolean =>
  typeof email === "string" && email.endsWith("@example.test");

/**
 * Work out what can go, without deleting anything.
 *
 * An order is deletable only when every item in it is a TEST product and the
 * buyer is a guest or a @example.test account. An order that contains any real
 * product is kept, and so is every TEST product it still references: a foreign
 * key cannot be argued with, and deleting a real order to remove a test row
 * would be the wrong trade.
 */
async function planCleanup(db: PrismaClient) {
  const orders = await db.order.findMany({
    where: { items: { some: {} } },
    select: {
      id: true,
      groupId: true,
      buyerId: true,
      buyer: { select: { email: true } },
      items: { select: { productId: true, product: { select: { slug: true } } } },
    },
    take: 5000,
  });

  const deletableOrders: string[] = [];
  const keptOrderIds: string[] = [];
  let ordersOwnedByRealBuyers = 0;
  const referencedProductIds = new Set<string>();

  for (const order of orders) {
    const allTestItems = order.items.every((item) => isTestSlug(item.product.slug));
    const testBuyer = order.buyerId === null || isTestEmail(order.buyer?.email);
    if (allTestItems && testBuyer) {
      deletableOrders.push(order.id);
      continue;
    }
    keptOrderIds.push(order.id);
    if (!testBuyer) ordersOwnedByRealBuyers += 1;
    for (const item of order.items) {
      if (isTestSlug(item.product.slug)) referencedProductIds.add(item.productId);
    }
  }

  const groupIds = [
    ...new Set(
      orders.filter((o) => deletableOrders.includes(o.id) && o.groupId).map((o) => o.groupId!),
    ),
  ];

  return {
    deletableOrderIds: deletableOrders,
    keptOrderIds,
    groupIds,
    referencedProductIds: [...referencedProductIds],
    ordersOwnedByRealBuyers,
  };
}

async function countPlan(db: PrismaClient) {
  const plan = await planCleanup(db);
  const orderFilter = { in: plan.deletableOrderIds };
  const referenced = plan.referencedProductIds;

  const [
    orderItems,
    payments,
    settlements,
    shipments,
    orderEvents,
    disputes,
    reviews,
    cartItems,
    carts,
    products,
    variants,
    inventory,
    images,
    categories,
    merchants,
    users,
    addresses,
  ] = await Promise.all([
    db.orderItem.count({ where: { orderId: orderFilter } }),
    db.payment.count({ where: { orderId: orderFilter } }),
    db.settlement.count({ where: { orderId: orderFilter } }),
    db.shipment.count({ where: { orderId: orderFilter } }),
    db.orderEvent.count({ where: { orderId: orderFilter } }),
    db.dispute.count({ where: { orderId: orderFilter } }),
    db.review.count({ where: { OR: [{ orderId: orderFilter }, { product: testProduct }, { merchant: testMerchant }] } }),
    db.cartItem.count({ where: { OR: [{ product: testProduct }, { cart: { user: testUser } }] } }),
    db.cart.count({ where: { user: testUser } }),
    db.product.count({ where: { AND: [testProduct, { id: { notIn: referenced } }] } }),
    db.productVariant.count({ where: { product: { AND: [testProduct, { id: { notIn: referenced } }] } } }),
    db.inventoryItem.count({ where: { product: { AND: [testProduct, { id: { notIn: referenced } }] } } }),
    db.productImage.count({ where: { product: { AND: [testProduct, { id: { notIn: referenced } }] } } }),
    db.category.count({ where: testCategory }),
    db.merchant.count({ where: testMerchant }),
    db.user.count({ where: testUser }),
    db.address.count({ where: { user: testUser } }),
  ]);

  const counts: CleanupCounts = {
    orderItems,
    orders: plan.deletableOrderIds.length,
    orderGroups: plan.groupIds.length,
    payments,
    settlements,
    shipments,
    orderEvents,
    disputes,
    reviews,
    cartItems,
    carts,
    products,
    variants,
    inventory,
    images,
    categories,
    merchants,
    users,
    addresses,
  };

  const kept = {
    ordersWithRealItems: plan.keptOrderIds.length,
    ordersOwnedByRealBuyers: plan.ordersOwnedByRealBuyers,
    testProductsStillReferenced: referenced.length,
    testMerchantsStillHoldingProducts: await db.merchant.count({
      where: { AND: [testMerchant, { products: { some: {} } }] },
    }),
    testUsersStillOwningOrders: await db.user.count({
      where: { AND: [testUser, { orders: { some: {} } }] },
    }),
  };

  return { plan, counts, kept };
}

export async function cleanupTestDataset(
  db: PrismaClient,
  options: CleanupOptions = {},
): Promise<CleanupReport> {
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

  const { plan, counts, kept } = await countPlan(db);

  if (options.dryRun) {
    console.log("[cleanup] DRY RUN - nothing deleted.");
    console.log("[cleanup] would delete:", JSON.stringify(counts));
    console.log("[cleanup] would keep:", JSON.stringify(kept));
    return { dryRun: true, counts, kept };
  }

  // Dependency order. Order children cascade from the order row, but order_items
  // point at products with RESTRICT, so they go first.
  const orderFilter = { in: plan.deletableOrderIds };

  await db.$transaction(
    async (tx) => {
      await tx.orderItem.deleteMany({ where: { orderId: orderFilter } });
      await tx.order.deleteMany({ where: { id: orderFilter } });

      // Order groups left with no orders at all.
      for (const groupId of plan.groupIds) {
        const remaining = await tx.order.count({ where: { groupId } });
        if (remaining === 0) {
          await tx.orderGroup.deleteMany({ where: { id: groupId } });
        }
      }

      await tx.cartItem.deleteMany({
        where: { OR: [{ product: testProduct }, { cart: { user: testUser } }] },
      });
      await tx.review.deleteMany({
        where: { OR: [{ product: testProduct }, { merchant: testMerchant }] },
      });

      // TEST products, except any still referenced by an order we kept.
      const deletableProducts = {
        AND: [testProduct, { id: { notIn: plan.referencedProductIds } }],
      };
      await tx.product.deleteMany({ where: deletableProducts });

      await tx.cart.deleteMany({ where: { user: testUser } });
      await tx.address.deleteMany({ where: { user: testUser } });

      // Merchants only when nothing of theirs is left.
      await tx.merchant.deleteMany({
        where: { AND: [testMerchant, { products: { none: {} } }] },
      });
      // Users only when nothing of theirs is left: a kept order keeps its buyer.
      await tx.user.deleteMany({
        where: {
          AND: [
            testUser,
            { merchant: { is: null } },
            { orders: { none: {} } },
            { orderGroups: { none: {} } },
          ],
        },
      });
      await tx.category.deleteMany({
        where: { AND: [testCategory, { products: { none: {} } }] },
      });
    },
    { maxWait: 20000, timeout: 120000 },
  );

  const after = await countTestDataset(db);
  console.log("[cleanup] deleted:", JSON.stringify(counts));
  console.log("[cleanup] kept:", JSON.stringify(kept));
  console.log("[cleanup] remaining test-marked records:", JSON.stringify(after));

  return { dryRun: false, counts, kept };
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
