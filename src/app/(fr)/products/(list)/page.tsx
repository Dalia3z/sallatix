import type { Metadata } from "next";

// Catalogue pages are cached at the edge and rebuilt in the background. The
// layout no longer reads the session, so this is safe: nothing on the page
// differs per visitor. Cart, checkout, account, order and admin stay dynamic.
export const revalidate = 60;

import { Link } from "@/components/locale-link";
import { listActiveCategories, listPublicProducts } from "@/lib/catalog/queries";
import { getT, type Locale } from "@/lib/i18n";
import { ProductFilters, type FilterParams } from "../_components/filters";
import { FiltersDrawer } from "../_components/filters-drawer";
import { InfiniteProducts } from "../_components/infinite-products";
import { SortControl } from "../_components/sort-control";
import { siteSocial } from "@/lib/seo/social";

/**
 * The listing, in three routes instead of one.
 *
 * `/products` used to read its filters off the query string, which made the
 * whole page dynamic: Next stamped it `private, no-store`, the CDN answered
 * MISS on every visit, and the first buyer after a quiet spell paid for a cold
 * function plus a cold database (~2.7s measured, against 0.2s warm). That is
 * the page paid traffic lands on.
 *
 * The catalogue is now split the same way the rayons already are:
 *
 *  - `/products` is page one of the unfiltered catalogue, rendered once and
 *    served from the edge. It reads nothing from the request, so it can be
 *    cached, and it is what an ad or a bookmark hits.
 *  - `/products/page/<n>` is page n of the same list, a path segment rather
 *    than `?page=`, for the same reason the rayons use one.
 *  - `/products/filtres` is the filtered, sorted, paginated view: the only one
 *    that is rendered per request, because its content really does depend on
 *    the request. It keeps the query string it was reached with, and the
 *    middleware rewrites a filtered `/products?…` onto it so every URL that
 *    already exists keeps working and keeps its address.
 *
 * What must not change is anything a buyer sees: both languages, the pagination
 * links a visitor without JavaScript uses, and the price on every tile. The
 * prices are rebuilt by `revalidateCatalogue()`, which now also purges the
 * `/page/<n>` routes.
 */
const PAGE_SIZE = 12;

/** The filters a listing URL can carry, with the page kept separate. */
export interface CatalogFilters extends FilterParams {
  sort: string;
}

/** The unfiltered, unsorted listing: what the cached routes render. */
export const NO_FILTERS: CatalogFilters = {
  q: "",
  category: "",
  minPrice: "",
  maxPrice: "",
  rating: "",
  condition: "",
  sort: "newest",
};

/** The filter fields, in the order they are written back to a URL. */
const FILTER_KEYS = [
  "q",
  "category",
  "minPrice",
  "maxPrice",
  "rating",
  "condition",
] as const;

export function parseCatalogFilters(
  searchParams: { [key: string]: string | string[] | undefined },
): CatalogFilters {
  const get = (name: string): string => {
    const v = searchParams[name];
    return (Array.isArray(v) ? (v[0] ?? "") : (v ?? "")).trim();
  };
  return {
    q: get("q"),
    category: get("category"),
    minPrice: get("minPrice"),
    maxPrice: get("maxPrice"),
    rating: get("rating"),
    condition: get("condition"),
    sort: get("sort") || "newest",
  };
}

/** True when the URL narrows the catalogue at all. */
export function hasActiveFilters(filters: CatalogFilters): boolean {
  return (
    FILTER_KEYS.some((key) => Boolean(filters[key])) || filters.sort !== "newest"
  );
}

/** The query string for a set of filters, without the page. */
export function filtersToQuery(filters: CatalogFilters): string {
  const sp = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = filters[key];
    if (value) sp.set(key, value);
  }
  if (filters.sort !== "newest") sp.set("sort", filters.sort);
  return sp.toString();
}

/** Where page one of the unfiltered listing lives. */
export const CATALOG_PATH = "/products";

/** Where page n of the unfiltered listing lives; page one is the catalogue. */
export function catalogPagePath(page: number): string {
  return page > 1 ? `${CATALOG_PATH}/page/${page}` : CATALOG_PATH;
}

/**
 * Where page n of *this* listing lives.
 *
 * An unfiltered page is a path segment, so it can be prerendered. A filtered
 * page keeps the query string, because the filters are the query string.
 */
export function listingPagePath(page: number, filters: CatalogFilters): string {
  if (!hasActiveFilters(filters)) return catalogPagePath(page);
  const query = filtersToQuery(filters);
  const params = new URLSearchParams(query);
  if (page > 1) params.set("page", String(page));
  const s = params.toString();
  return s ? `${CATALOG_PATH}?${s}` : CATALOG_PATH;
}

function parsePageNumber(value: string | undefined): number {
  const parsed = Number((value ?? "").trim() || "1");
  return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 1;
}

export { parsePageNumber as parseCatalogPageNumber };

/**
 * Title, description and canonical for one page of the listing.
 *
 * `page` and `filters` are arguments, not something read off the request: the
 * cached routes call this with constants, and only the filtered route passes
 * what the URL actually said. That is what lets the catalogue be rendered once.
 */
export function frenchCatalogMetadata(
  page: number,
  filters: CatalogFilters,
): Metadata {
  const filtered = ["q", "minPrice", "maxPrice", "rating", "condition"].some(
    (key) => Boolean(filters[key as keyof CatalogFilters]),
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

  if (filters.category) {
    return {
      title: "Produits",
      alternates: {
        canonical: `/categories/${filters.category}`,
        languages: {
          "fr-MA": `/categories/${filters.category}`,
          "ar-MA": `/ar/categories/${filters.category}`,
          "x-default": `/categories/${filters.category}`,
        },
      },
    };
  }

  const canonical = catalogPagePath(page);
  return {
    title: "Tous les produits",
    description:
      "Tout le catalogue Sallatix à prix en dirhams : santé, maison, téléphonie et sport. Livraison partout au Maroc, paiement à la livraison.",
    // A paginated listing is its own page: page 2 canonicalises to page 2, not
    // to page 1, or the deeper products never get a page of their own.
    alternates: {
      canonical,
      languages: {
        "fr-MA": canonical,
        "ar-MA": localeArabicPath(canonical),
        "x-default": canonical,
      },
    },
    openGraph: {
      type: "website",
      siteName: "Sallatix",
      title: "Tous les produits · Sallatix",
      description:
        "Tout le catalogue Sallatix à prix en dirhams. Livraison partout au Maroc, paiement à la livraison.",
      url: canonical,
      images: siteSocial().images,
    },
    twitter: siteSocial().twitter,
  };
}

/** The Arabic twin of a French catalogue path. */
function localeArabicPath(path: string): string {
  return path === "/" ? "/ar" : `/ar${path}`;
}

/** The Arabic title and canonical for one page of the listing. */
export function arabicCatalogMetadata(
  page: number,
  filters: CatalogFilters,
): Metadata {
  const filtered = ["q", "minPrice", "maxPrice", "rating", "condition"].some(
    (key) => Boolean(filters[key as keyof CatalogFilters]),
  );
  if (filtered) {
    return { title: "المنتجات", robots: { index: false, follow: true } };
  }
  if (filters.category) {
    return {
      title: "المنتجات",
      alternates: {
        canonical: `/ar/categories/${filters.category}`,
        languages: {
          "fr-MA": `/categories/${filters.category}`,
          "ar-MA": `/ar/categories/${filters.category}`,
          "x-default": `/categories/${filters.category}`,
        },
      },
    };
  }

  const canonical = `/ar${catalogPagePath(page)}`;
  return {
    title: "كل المنتجات",
    description:
      "كل منتجات Sallatix بأسعار بالدرهم: صحة، منزل، هواتف ورياضة. التوصيل إلى جميع أنحاء المغرب، والدفع عند التسليم.",
    alternates: {
      canonical,
      languages: {
        "fr-MA": catalogPagePath(page),
        "ar-MA": canonical,
        "x-default": catalogPagePath(page),
      },
    },
    openGraph: {
      type: "website",
      siteName: "Sallatix",
      locale: "ar_MA",
      title: "كل المنتجات · Sallatix",
      description:
        "كل منتجات Sallatix بأسعار بالدرهم. التوصيل إلى جميع أنحاء المغرب، والدفع عند التسليم.",
      url: canonical,
      images: siteSocial().images,
    },
    twitter: siteSocial().twitter,
  };
}

/**
 * The listing itself.
 *
 * Every route that shows the catalogue renders this: the two cached ones with
 * `NO_FILTERS`, the filtered one with what the URL said. It reads no request
 * data of its own, which is the whole point.
 */
export async function CatalogView({
  locale = "fr",
  page = 1,
  filters = NO_FILTERS,
}: {
  locale?: Locale;
  page?: number;
  filters?: CatalogFilters;
}) {
  const t = getT(locale);
  // Defaults, because the filter fields are optional on the type: a route that
  // passes only `sort` still gets empty strings, not undefined.
  const {
    q = "",
    category = "",
    minPrice = "",
    maxPrice = "",
    rating = "",
    condition = "",
    sort = "newest",
  } = filters;

  // Convert dirhams (MAD, 2 decimals) to integer minor units.
  const toMinor = (s: string): number | undefined => {
    if (!s) return undefined;
    const n = Number(s);
    if (!Number.isFinite(n) || n < 0) return undefined;
    return Math.round(n * 100);
  };

  const [result, categories] = await Promise.all([
    listPublicProducts(page, PAGE_SIZE, {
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

  const queryString = filtersToQuery(filters);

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
                      href={listingPagePath(page - 1, filters)}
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
                      href={listingPagePath(page + 1, filters)}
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

/**
 * Page one of the French catalogue.
 *
 * It takes no props and reads nothing from the request, so Next renders it at
 * build time and serves it from the edge: the first buyer after a quiet spell
 * waits for a cache hit, not for a cold function and a cold database.
 */
export default function FrenchCatalogRoute() {
  return <CatalogView locale="fr" page={1} filters={NO_FILTERS} />;
}

export function generateMetadata(): Metadata {
  return frenchCatalogMetadata(1, NO_FILTERS);
}
