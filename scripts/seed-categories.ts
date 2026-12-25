import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  STORE_CATEGORIES,
  validateStoreCategories,
} from "../src/lib/catalog/categories";

/**
 * Seeds the 50 store categories. Idempotent — upserts by slug and marks every
 * category active.
 *
 * Usage:
 *   node --env-file=.env.local --import tsx scripts/seed-categories.ts
 */
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

async function main(): Promise<void> {
  const validation = validateStoreCategories();
  if (!validation.ok) {
    throw new Error(`Invalid catalogue: ${validation.errors.join(", ")}`);
  }

  let created = 0;
  for (const [position, c] of STORE_CATEGORIES.entries()) {
    const existing = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, isActive: true, position },
      create: { name: c.name, slug: c.slug, isActive: true, position },
    });
    if (existing.position !== position) {
      await prisma.category.update({
        where: { id: existing.id },
        data: { position },
      });
    }
    created += 1;
  }

  console.log(`[categories] upserted ${created} categories.`);
}

main()
  .catch((err) => {
    console.error("[categories] failed:", err instanceof Error ? err.message : err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
