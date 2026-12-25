import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

/**
 * Seed demo product reviews (a "verified purchase" demo order + a PUBLISHED
 * review) for the first PUBLISHED products. Idempotent — skips products that
 * this demo buyer has already reviewed.
 */
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

const REVIEWS = [
  { rating: 5, title: "Excellent quality", body: "Exactly as described. Fast delivery and great quality." },
  { rating: 4, title: "Very good", body: "Good value for money. Would recommend." },
  { rating: 5, title: "Perfect", body: "Very happy with this purchase. Great seller." },
  { rating: 4, title: "Good product", body: "Works well and arrived quickly." },
  { rating: 3, title: "Okay", body: "Decent, but shipping was a bit slow." },
  { rating: 5, title: "Love it", body: "Best purchase I've made. Highly recommend!" },
  { rating: 4, title: "Nice", body: "Solid quality, matches the photos." },
  { rating: 5, title: "Top notch", body: "Great product and smooth transaction." },
];

async function main(): Promise<void> {
  const buyer = await prisma.user.upsert({
    where: { email: "reviews@example.test" },
    update: {},
    create: {
      email: "reviews@example.test",
      name: "Happy Customer (TEST)",
      role: "BUYER",
      locale: "ar",
    },
  });

  const products = await prisma.product.findMany({
    where: { status: "PUBLISHED" },
    select: {
      id: true,
      name: true,
      merchantId: true,
      priceMinor: true,
      currency: true,
      sku: true,
    },
    take: 12,
  });

  let created = 0;
  for (let i = 0; i < products.length; i++) {
    const product = products[i]!;
    const review = REVIEWS[i % REVIEWS.length]!;

    const existing = await prisma.review.findFirst({
      where: { buyerId: buyer.id, productId: product.id, type: "PRODUCT" },
    });
    if (existing) continue;

    const order = await prisma.order.create({
      data: {
        reference: `REV-${Date.now()}-${i}`,
        buyerId: buyer.id,
        merchantId: product.merchantId,
        status: "DELIVERED",
        paymentState: "PAID",
        paymentMethod: "CASH_ON_DELIVERY",
        currency: product.currency,
        subtotalMinor: product.priceMinor,
        discountMinor: 0,
        deliveryFeeMinor: 0,
        totalMinor: product.priceMinor,
      },
    });
    await prisma.orderItem.create({
      data: {
        orderId: order.id,
        productId: product.id,
        nameSnapshot: product.name,
        skuSnapshot: product.sku,
        unitPriceMinor: product.priceMinor,
        currency: product.currency,
        quantity: 1,
        lineTotalMinor: product.priceMinor,
      },
    });
    await prisma.review.create({
      data: {
        orderId: order.id,
        buyerId: buyer.id,
        productId: product.id,
        type: "PRODUCT",
        rating: review.rating,
        title: review.title,
        body: review.body,
        status: "PUBLISHED",
      },
    });
    created += 1;
  }

  console.log(`[reviews] products=${products.length} created=${created}`);
}

main()
  .catch((err) => {
    console.error("[reviews] failed:", err instanceof Error ? err.message : err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
