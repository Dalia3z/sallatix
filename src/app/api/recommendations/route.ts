import { NextResponse } from "next/server";
import { listPublicProducts, type PublicProduct } from "@/lib/catalog/queries";

/**
 * "Suggested for you", from the categories this browser has looked at.
 *
 * The client sends the category slugs it remembers and gets back products from
 * those categories. Nothing about the visitor is stored here: the same request
 * with the same categories returns the same products, and the response is
 * cacheable at the edge for a minute.
 *
 * Only what the catalogue already offers publicly is returned - published,
 * approved, in stock - because it goes through listPublicProducts, the same
 * query the listing page uses. A product that sells out disappears from the
 * suggestions on the next request.
 */
export const revalidate = 60;

function serialize(product: PublicProduct) {
  return {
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
    ratingAverage: product.ratingAverage ?? null,
    reviewCount: product.reviewCount ?? product.reviews.length,
  };
}

export async function GET(request: Request): Promise<NextResponse> {
  const { searchParams } = new URL(request.url);
  const categories = (searchParams.get("cats") ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean)
    .slice(0, 3);
  const exclude = new Set(
    (searchParams.get("exclude") ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean),
  );
  const limitParam = Number(searchParams.get("limit") ?? "8");
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 12) : 8;

  if (categories.length === 0) {
    return NextResponse.json({ items: [] });
  }

  const pages = await Promise.all(
    categories.map((slug) => listPublicProducts(1, limit + exclude.size, { categorySlug: slug })),
  );

  const seen = new Set<string>();
  const items: PublicProduct[] = [];
  for (const page of pages) {
    if (!page.ok) continue;
    for (const product of page.data.items) {
      if (exclude.has(product.slug) || seen.has(product.slug)) continue;
      seen.add(product.slug);
      items.push(product);
    }
  }

  return NextResponse.json({ items: items.slice(0, limit).map(serialize) });
}
