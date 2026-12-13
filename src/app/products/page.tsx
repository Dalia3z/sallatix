import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { listActiveCategories, listPublicProducts } from "@/lib/catalog/queries";
import { ProductFilters, type FilterParams } from "./_components/filters";
import { FiltersDrawer } from "./_components/filters-drawer";
import { SortControl } from "./_components/sort-control";

export const metadata: Metadata = { title: "Products" };

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const get = (name: string): string => {
    const v = sp[name];
    return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
  };

  const parsed = Number(get("page") || "1");
  const page = Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 1;
  const q = get("q").trim();
  const category = get("category").trim();
  const minPrice = get("minPrice").trim();
  const maxPrice = get("maxPrice").trim();
  const rating = get("rating").trim();
  const condition = get("condition").trim();
  const sort = get("sort").trim() || "newest";

  // Convert dirhams (MAD, 2 decimals) to integer minor units.
  const toMinor = (s: string): number | undefined => {
    if (!s) return undefined;
    const n = Number(s);
    if (!Number.isFinite(n) || n < 0) return undefined;
    return Math.round(n * 100);
  };

  const [result, categories] = await Promise.all([
    listPublicProducts(page, 12, {
      query: q || undefined,
      categorySlug: category || undefined,
      minPriceMinor: toMinor(minPrice),
      maxPriceMinor: toMinor(maxPrice),
      minRating: rating ? Number(rating) : undefined,
      condition: condition || undefined,
      sort: sort || undefined,
    }),
    listActiveCategories(),
  ]);

  const filterParams: FilterParams = {
    q,
    category,
    minPrice,
    maxPrice,
    rating,
    condition,
  };
  const activeFilterCount = [q, category, minPrice, maxPrice, rating, condition].filter(
    Boolean,
  ).length;
  const catData = categories.ok ? categories.data : [];

  const pageHref = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    if (minPrice) params.set("minPrice", minPrice);
    if (maxPrice) params.set("maxPrice", maxPrice);
    if (rating) params.set("rating", rating);
    if (condition) params.set("condition", condition);
    if (sort !== "newest") params.set("sort", sort);
    params.set("page", String(p));
    return `/products?${params.toString()}`;
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-950">
            {q ? `Results for “${q}”` : "Explore products"}
          </h1>
          <p className="mt-1 text-sm text-brand-900/70">
            {result.ok ? `${result.data.total} products` : "Browse the catalog"}
            {activeFilterCount > 0 ? " · filtered" : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <SortControl current={sort} />
          <div className="lg:hidden">
            <FiltersDrawer activeCount={activeFilterCount}>
              <ProductFilters params={filterParams} categories={catData} />
            </FiltersDrawer>
          </div>
        </div>
      </header>

      <div className="flex gap-6">
        {/* Desktop sidebar */}
        <aside className="hidden w-60 shrink-0 lg:block">
          <div className="sticky top-20 rounded-2xl border border-brand-100 bg-surface p-4">
            <ProductFilters params={filterParams} categories={catData} />
          </div>
        </aside>

        {/* Results */}
        <div className="min-w-0 flex-1">
          {!result.ok ? (
            <div className="rounded-xl border border-dashed border-brand-200 bg-surface p-10 text-center text-sm text-brand-900/70">
              The catalog is temporarily unavailable. Please try again later.
            </div>
          ) : result.data.items.length === 0 ? (
            <div className="rounded-xl border border-brand-100 bg-surface p-10 text-center">
              <p className="text-sm text-brand-900/70">
                No products match your filters.
              </p>
              <Link
                href="/products"
                className="mt-4 inline-block rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
              >
                Clear filters
              </Link>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                {result.data.items.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>

              <nav className="mt-8 flex items-center justify-between text-sm">
                {page > 1 ? (
                  <Link
                    href={pageHref(page - 1)}
                    className="rounded-lg border border-brand-200 px-3 py-2 text-brand-900 hover:bg-brand-50"
                  >
                    Previous
                  </Link>
                ) : (
                  <span />
                )}
                <span className="text-brand-900/60">
                  Page {result.data.page} of {result.data.totalPages}
                </span>
                {page < result.data.totalPages ? (
                  <Link
                    href={pageHref(page + 1)}
                    className="rounded-lg border border-brand-200 px-3 py-2 text-brand-900 hover:bg-brand-50"
                  >
                    Next
                  </Link>
                ) : (
                  <span />
                )}
              </nav>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
