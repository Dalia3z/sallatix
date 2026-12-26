import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

/**
 * Public autocomplete endpoint. Returns matching products + categories for a
 * partial query (used by the instant-search dropdown in the header).
 */
export async function GET(request: Request): Promise<NextResponse> {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();

  if (q.length < 2) {
    return NextResponse.json({ products: [], categories: [] });
  }

  try {
    const [products, categories] = await Promise.all([
      prisma.product.findMany({
        where: {
          status: "PUBLISHED",
          moderationStatus: "APPROVED",
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { brand: { contains: q, mode: "insensitive" } },
          ],
        },
        take: 5,
        orderBy: { createdAt: "desc" },
        select: {
          name: true,
          slug: true,
          priceMinor: true,
          salePriceMinor: true,
          currency: true,
          images: {
            select: { objectKey: true },
            orderBy: [{ isPrimary: "desc" }, { position: "asc" }],
            take: 1,
          },
        },
      }),
      prisma.category.findMany({
        where: { isActive: true, name: { contains: q, mode: "insensitive" } },
        take: 3,
        orderBy: { position: "asc" },
        select: { name: true, slug: true },
      }),
    ]);

    return NextResponse.json({
      products: products.map((p) => ({
        name: p.name,
        slug: p.slug,
        priceMinor:
          p.salePriceMinor != null && p.salePriceMinor < p.priceMinor
            ? p.salePriceMinor
            : p.priceMinor,
        currency: p.currency,
        image: p.images[0]?.objectKey ?? null,
      })),
      categories: categories.map((c) => ({ name: c.name, slug: c.slug })),
    });
  } catch (err) {
    console.error("[search] failed:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { products: [], categories: [] },
      { status: 500 },
    );
  }
}
