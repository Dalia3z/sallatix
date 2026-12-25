import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

/**
 * DEMO SEED DATA.
 *
 * Every record created here is clearly marked as demonstration content
 * (`demo.sallatix.local` emails, "DEMO" prefixes, the "mock" carrier). This
 * seed must never be used to fabricate production content, reviews, sales
 * figures, or merchant legitimacy.
 *
 * Run with: npm run db:seed  (requires a reachable PostgreSQL database)
 */
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

async function main() {
  console.log("Seeding DEMO data (demonstration content only)...");

  const demoSellerUser = await prisma.user.upsert({
    where: { email: "seller@demo.sallatix.local" },
    update: {},
    create: {
      email: "seller@demo.sallatix.local",
      name: "DEMO Seller",
      role: "SELLER",
      locale: "ar",
    },
  });

  const demoMerchant = await prisma.merchant.upsert({
    where: { slug: "demo-store" },
    update: {},
    create: {
      ownerId: demoSellerUser.id,
      name: "DEMO Store (demonstration)",
      slug: "demo-store",
      description: "Demonstration merchant. Not a real business.",
      status: "ACTIVE",
    },
  });

  const electronics = await prisma.category.upsert({
    where: { slug: "phones-electronics" },
    update: {},
    create: {
      name: "Phones & Electronics (DEMO)",
      slug: "phones-electronics",
      isActive: true,
    },
  });

  const clothing = await prisma.category.upsert({
    where: { slug: "clothing" },
    update: {},
    create: {
      name: "Clothing (DEMO)",
      slug: "clothing",
      isActive: true,
    },
  });

  const demoProducts = [
    {
      slug: "demo-wireless-headphones",
      name: "DEMO Wireless Headphones",
      priceMinor: 29900,
      categoryId: electronics.id,
      sku: "DEMO-SKU-001",
      onHand: 50,
      lowStockThreshold: 5,
    },
    {
      slug: "demo-cotton-tshirt",
      name: "DEMO Cotton T-Shirt",
      priceMinor: 9900,
      categoryId: clothing.id,
      sku: "DEMO-SKU-002",
      onHand: 5,
      lowStockThreshold: 3,
    },
  ];

  for (const p of demoProducts) {
    const product = await prisma.product.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        merchantId: demoMerchant.id,
        categoryId: p.categoryId,
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        priceMinor: p.priceMinor,
        currency: "MAD",
        status: "PUBLISHED",
        moderationStatus: "APPROVED",
        description:
          "Demonstration product. Not real inventory and not for sale.",
      },
    });

    const existingInventory = await prisma.inventoryItem.findFirst({
      where: { productId: product.id },
    });
    if (!existingInventory) {
      await prisma.inventoryItem.create({
        data: {
          productId: product.id,
          sku: p.sku,
          onHand: p.onHand,
          reserved: 0,
          lowStockThreshold: p.lowStockThreshold,
        },
      });
    }
  }

  await prisma.carrier.upsert({
    where: { code: "mock" },
    update: {},
    create: {
      code: "mock",
      name: "Mock Carrier (demo)",
      status: "ACTIVE",
      codSupported: true,
      regions: ["MA"],
      capabilities: {
        createShipment: true,
        trackShipment: true,
        cancelShipment: true,
        codRemittance: true,
        webhooks: false,
      },
    },
  });

  console.log("Demo seed complete (seller, merchant, categories, products, inventory, mock carrier).");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
