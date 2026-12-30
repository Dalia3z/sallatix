/**
 * The catalogue listing, shared by two routes.
 *
 * `/products` renders this with no filters at all and is prerendered: it is the
 * page a buyer lands on, and it is the same for everybody. A listing URL that
 * carries a query string is rewritten by middleware to `/lister`, which renders
 * the same view with the filters the visitor asked for. Both routes are thin
 * wrappers around this component, so the two can never drift apart.
 */
import type { Metadata } from "next";
import { Link } from "@/components/locale-link";
import { listActiveCategories, listPublicProducts } from "@/lib/catalog/queries";
import { getT, type Locale } from "@/lib/i18n";
import { ProductFilters, type FilterParams } from "@/app/(fr)/products/_components/filters";
import { FiltersDrawer } from "@/app/(fr)/products/_components/filters-drawer";
import { InfiniteProducts } from "@/app/(fr)/products/_components/infinite-products";
import { SortControl } from "@/app/(fr)/products/_components/sort-control";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const get = (name: string): string => {
    const v = sp[name];
    return (Array.isArray(v) ? (v[0] ?? "") : (v ?? "")).trim();
  };
  const category = get("category");
  const pageParam = Number(get("page") || "1");
  const page = Number.isFinite(pageParam) && pageParam >= 1 ? Math.floor(pageParam) : 1;
  const filtered = ["q", "minPrice", "maxPrice", "rating", "condition"].some((key) =>
    Boolean(get(key)),
  );

  // A filtered view is the same products rearranged: it is for the buyer in
  // front of it, not for the index. A category filter points at the category's
  // own page instead, so the two do not compete for the same query.
  if (filtered) {
    return {
      title: "Produits",
      robots: { index: false, follow: true },
    };
  }

  if (category) {
    return {
      title: "Produits",
      alternates: {
        canonical: `/categories/${category}`,
        languages: {
          "fr-MA": `/categories/${category}`,
          "ar-MA": `/ar/categories/${category}`,
          "x-default": `/categories/${category}`,
        },
      },
    };
  }

  return {
    title: "Tous les produits",
    description:
      "Tout le catalogue Sallatix à prix en dirhams : santé, maison, téléphonie et sport. Livraison partout au Maroc, paiement à la livraison.",
    // A paginated listing is its own page: page 2 canonicalises to page 2, not
    // to page 1, or the deeper products never get a page of their own.
    alternates: {
      canonical: page > 1 ? `/products?page=${page}` : "/products",
      languages: {
        "fr-MA": page > 1 ? `/products?page=${page}` : "/products",
        "ar-MA": page > 1 ? `/ar/products?page=${page}` : "/ar/products",
        "x-default": page > 1 ? `/products?page=${page}` : "/products",
      },
    },
    openGraph: {
      type: "website",
      siteName: "Sallatix",
      title: "Tous les produits · Sallatix",
      description:
        "Tout le catalogue Sallatix à prix en dirhams. Livraison partout au Maroc, paiement à la livraison.",
      url: "/products",
    },
  };
}

/** The current filters with a different page number. */
function pageHref(page: number, queryString: string): string {
  const params = new URLSearchParams(queryString);
  params.set("page", String(page));
  return `/products?${params.toString()}`;
}

export async function CatalogPage({
  locale = "fr",
  searchParams,
}: {
  locale?: Locale;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const t = getT(locale);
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

  const filterQuery = new URLSearchParams();
  if (q) filterQuery.set("q", q);
  if (category) filterQuery.set("category", category);
  if (minPrice) filterQuery.set("minPrice", minPrice);
  if (maxPrice) filterQuery.set("maxPrice", maxPrice);
  if (rating) filterQuery.set("rating", rating);
  if (condition) filterQuery.set("condition", condition);
  if (sort !== "newest") filterQuery.set("sort", sort);
  const queryString = filterQuery.toString();

  return (
    <main className="mx-auto max-w-[1320px] px-4 py-8 md:px-6 md:py-12 lg:px-10">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-sand-200 pb-4 md:mb-8">
        <div>
          <h1 className="font-display text-title font-semibold tracking-tight text-ink">
            {q ? t.listing.resultsFor(q) : t.listing.title}
          </h1>
          <p className="mt-1 text-meta text-sand-600">
            {result.ok ? t.listing.count(result.data.total) : t.listing.title}
            {activeFilterCount > 0 ? ` · ${t.listing.filtered}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <SortControl current={sort} />
          <div className="lg:hidden">
            <FiltersDrawer activeCount={activeFilterCount}>
              <ProductFilters params={filterParams} categories={catData} titleHidden locale={locale} />
            </FiltersDrawer>
          </div>
        </div>
      </header>

      <div className="flex gap-6">
        {/* Desktop sidebar */}
        <aside className="hidden w-60 shrink-0 lg:block">
          <div className="sticky top-24 rounded-md border border-sand-200 bg-surface p-4">
            <ProductFilters params={filterParams} categories={catData} locale={locale} />
          </div>
        </aside>

        {/* Results */}
        <div className="min-w-0 flex-1">
          {!result.ok ? (
            <div className="rounded-md border border-dashed border-sand-300 px-6 py-12 text-center text-body text-sand-600">
              {t.listing.unavailable}
            </div>
          ) : result.data.items.length === 0 ? (
            <div className="rounded-md border border-sand-200 bg-surface px-6 py-12 text-center">
              {/* A search that finds nothing is not a filter problem: telling
                  the buyer to clear filters when they typed a word sends them
                  to a button that cannot help. */}
              <p className="text-body text-sand-700">
                {q ? t.search.noResults(q) : t.listing.noResults}
              </p>
              <Link
                href="/products"
                className="mt-4 inline-flex h-11 items-center rounded-sm border border-sand-300 px-5 text-body font-medium text-ink transition-colors duration-150 hover:border-brand-600 hover:text-brand-700"
              >
                {q ? t.listing.seeAll : t.listing.clearFilters}
              </Link>
            </div>
          ) : (
            <>
              <InfiniteProducts
                initialItems={result.data.items}
                totalPages={result.data.totalPages}
                queryString={queryString}
              />
              {/* The infinite list is fetched by script; these links are the
                  same pages for a crawler, and the way through for anyone whose
                  JavaScript did not run. */}
              {result.data.totalPages > 1 ? (
                <nav
                  aria-label={t.categories.pageOf(page, result.data.totalPages)}
                  className="mt-8 flex flex-wrap items-center justify-center gap-2 text-body"
                >
                  {page > 1 ? (
                    <Link
                      href={pageHref(page - 1, queryString)}
                      className="rounded-sm border border-sand-300 px-4 py-2 text-ink transition-colors duration-150 hover:bg-sand-100"
                    >
                      {t.categories.previous}
                    </Link>
                  ) : null}
                  <span className="px-2 text-meta text-sand-600">
                    {t.categories.pageOf(page, result.data.totalPages)}
                  </span>
                  {page < result.data.totalPages ? (
                    <Link
                      href={pageHref(page + 1, queryString)}
                      className="rounded-sm border border-sand-300 px-4 py-2 text-ink transition-colors duration-150 hover:bg-sand-100"
                    >
                      {t.categories.next}
                    </Link>
                  ) : null}
                </nav>
              ) : null}
            </>
          )}
        </div>
      </div>
    </main>
  );
}

export default CatalogPage;
