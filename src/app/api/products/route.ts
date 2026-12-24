import { NextResponse } from "next/server";
import { listPublicProducts } from "@/lib/catalog/queries";

/**
 * Public product feed for infinite scroll on /products. Returns one page of
 * serialized products using the same filters + sort as the server-rendered
 * listing.
 */
export async function GET(request: Request): Promise<NextResponse> {
  const { searchParams } = new URL(request.url);
  const parsed = Number(searchParams.get("page") ?? "1");
  const page = Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 1;
  const q = (searchParams.get("q") ?? "").trim();
  const category = (searchParams.get("category") ?? "").trim();
  const minPrice = (searchParams.get("minPrice") ?? "").trim();
  const maxPrice = (searchParams.get("maxPrice") ?? "").trim();
  const rating = (searchParams.get("rating") ?? "").trim();
  const condition = (searchParams.get("condition") ?? "").trim();
  const sort = (searchParams.get("sort") ?? "newest").trim();

  const toMinor = (s: string): number | undefined => {
    if (!s) return undefined;
    const n = Number(s);
    return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : undefined;
  };

  const result = await listPublicProducts(page, 12, {
    query: q || undefined,
    categorySlug: category || undefined,
    minPriceMinor: toMinor(minPrice),
    maxPriceMinor: toMinor(maxPrice),
    minRating: rating ? Number(rating) : undefined,
    condition: condition || undefined,
    sort: sort || undefined,
  });

  if (!result.ok) {
    return NextResponse.json({ error: "unavailable" }, { status: 500 });
  }

  return NextResponse.json({
    items: result.data.items.map((p) => ({
      ...p,
      createdAt: p.createdAt.toISOString(),
    })),
    page: result.data.page,
    totalPages: result.data.totalPages,
  });
}
