import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { cleanupTestDataset } from "./cleanup-test-dataset";
import { importCatalog } from "./import-products";

/**
 * REPLACE THE CATALOGUE IN ONE STEP.
 *
 * Imports the real products and then removes the TEST dataset, in that order,
 * so the store is never empty in between. It refuses to delete the TEST data if
 * the import did not leave at least one purchasable product behind.
 *
 * Usage:
 *   npx tsx scripts/replace-catalog.ts --file catalog/products.json \
 *     --images catalog/images [--production]
 *
 * --production is required to touch the live database and also needs
 * CONFIRM_DELETE=delete-test-dataset in the environment.
 */

function argValue(argv: string[], name: string): string | undefined {
  const index = argv.indexOf(`--${name}`);
  return index >= 0 ? argv[index + 1] : undefined;
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  const file = argValue(argv, "file") ?? "catalog/products.json";
  const imagesDir = argValue(argv, "images");
  const production = argv.includes("--production");

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
  try {
    console.log(`[replace] 1/2 importing ${file}`);
    const summary = await importCatalog(prisma, { file, imagesDir });

    const purchasable = await prisma.product.count({
      where: { status: "PUBLISHED", moderationStatus: "APPROVED" },
    });
    if (purchasable === 0) {
      throw new Error(
        "The import left no purchasable product behind. Refusing to delete the " +
          "TEST dataset - the store would be empty.",
      );
    }
    console.log(
      `[replace] import done: products=${summary.products} variants=${summary.variants} ` +
        `images=${summary.images}; purchasable in store=${purchasable}`,
    );

    console.log("[replace] 2/2 removing the TEST dataset");
    const cleaned = await cleanupTestDataset(prisma, { allowProduction: production });
    console.log(`[replace] deleted: ${JSON.stringify(cleaned.counts)}`);
    console.log(`[replace] kept: ${JSON.stringify(cleaned.kept)}`);

    const finalCount = await prisma.product.count({
      where: { status: "PUBLISHED", moderationStatus: "APPROVED" },
    });
    console.log(`[replace] done. Purchasable products now: ${finalCount}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("[replace] failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
