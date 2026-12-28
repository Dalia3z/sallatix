import { NextResponse } from "next/server";
import { getPublicProductBySlug } from "@/lib/catalog/queries";

/**
 * "Recently viewed": fresh data for the products this browser remembers.
 *
 * The slugs come from the visitor's localStorage, which means they are user
 * input: the list is capped, and each slug is looked up through the same public
 * query a product page uses, so an unpublished or sold-out product simply comes
 * back empty and drops out of the rail. Prices are always the current ones -
 * the rail never shows a price it read from storage.
 */
export const revalidate = 60;

export async function GET(request: Request): Promise<NextResponse> {
  const { searchParams } = new URL(request.url);
  const slugs = (searchParams.get("slugs") ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean)
    .slice(0, 8);

  if (slugs.length === 0) return NextResponse.json({ items: [] });

  const results = await Promise.all(slugs.map((slug) => getPublicProductBySlug(slug)));

  const items = results
    .map((result) => (result.ok ? result.data : null))
    .filter((product): product is NonNullable<typeof product> => product !== null)
    .map((product) => ({
      id: product.id,
      name: product.name,
      slug: product.slug,
      priceMinor: product.priceMinor,
      salePriceMinor: product.salePriceMinor,
      currency: product.currency,
      condition: product.condition,
      category: product.category,
      images: product.images.slice(0, 1),
      reviews: product.reviews,
      ratingAverage: null as number | null,
      reviewCount: product.reviews.length,
    }));

  return NextResponse.json({ items });
}
