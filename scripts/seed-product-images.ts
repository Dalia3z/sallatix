import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

/**
 * Seed deterministic placeholder product images (Lorem Picsum) for every
 * PUBLISHED product that has no image yet. Idempotent — re-running skips
 * products that already have an image.
 *
 * Usage (target DB env must be active):
 *   npx tsx scripts/seed-product-images.ts
 */
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

async function main(): Promise<void> {
  const products = await prisma.product.findMany({
    where: { status: "PUBLISHED" },
    select: { id: true, slug: true, name: true },
  });

  let created = 0;
  let skipped = 0;

  for (const product of products) {
    const existing = await prisma.productImage.findFirst({
      where: { productId: product.id },
      select: { id: true },
    });
    if (existing) {
      skipped += 1;
      continue;
    }

    await prisma.productImage.create({
      data: {
        productId: product.id,
        objectKey: `https://picsum.photos/seed/${product.slug}/800/800`,
        altText: product.name,
        position: 0,
        isPrimary: true,
      },
    });
    created += 1;
  }

  console.log(
    `[images] products=${products.length} created=${created} skipped=${skipped}`,
  );
}

main()
  .catch((err) => {
    console.error("[images] failed:", err instanceof Error ? err.message : err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
