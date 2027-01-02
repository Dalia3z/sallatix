import { getT, localePath, type Locale } from "@/lib/i18n";
import { categoryName } from "@/lib/i18n/catalog-ar";

/**
 * Filters are plain links, not router links.
 *
 * A filtered listing is the same path with a different query string, so the
 * router keeps the page it already has in its client cache and only swaps the
 * address bar: measured on the live store, clicking a category changed the URL
 * to `?category=maison` and left the 551-product page on screen. A plain anchor
 * asks the server for the address it names, which the middleware rewrites onto
 * the filtered route, and the buyer gets the products they asked for. The
 * price/rating form below has always worked this way.
 */
export interface FilterParams {
  q?: string;
  category?: string;
  minPrice?: string;
  maxPrice?: string;
  rating?: string;
  condition?: string;
}

const inputClass =
  "w-full rounded-sm border border-sand-300 bg-surface px-3 py-2 text-body text-ink outline-none transition-colors duration-150 focus:border-brand-600";
const selectClass =
  "mt-2 h-10 w-full rounded-sm border border-sand-300 bg-surface px-3 text-body text-ink outline-none transition-colors duration-150 focus:border-brand-600";
const sectionClass = "mb-5";
const labelClass =
  "block text-meta font-semibold uppercase tracking-[0.12em] text-sand-600";

function buildHref(
  params: FilterParams,
  overrides: Partial<FilterParams>,
): string {
  const merged = { ...params, ...overrides };
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(merged)) {
    if (v) sp.set(k, v);
  }
  const s = sp.toString();
  return s ? `/products?${s}` : "/products";
}

export function ProductFilters({
  locale = "fr",
  params,
  categories,
  titleHidden = false,
}: {
  locale?: Locale;
  params: FilterParams;
  categories: { id: string; name: string; slug: string }[];
  /** The drawer already prints "Filtres" in its own header. */
  titleHidden?: boolean;
}) {
  const t = getT(locale);
  const activeCount = [
    params.q,
    params.category,
    params.minPrice,
    params.maxPrice,
    params.rating,
    params.condition,
  ].filter(Boolean).length;

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className={titleHidden ? "sr-only" : "text-body font-semibold text-ink"}>
          {t.listing.filters}
        </h2>
        {activeCount > 0 ? (
          <a
            href={localePath(locale, "/products")}
            className="text-meta font-medium text-brand-700 hover:text-brand-800"
          >
            {t.listing.clearAll}
          </a>
        ) : null}
      </div>

      {/* Categories */}
      <div className={`${sectionClass} mt-4`}>
        <h3 className={labelClass}>{t.listing.category}</h3>
        <ul className="mt-2 space-y-0.5 text-body">
          <li>
            <a
              href={localePath(locale, buildHref(params, { category: undefined }))}
              className={`block rounded-sm px-3 py-2 transition-colors duration-150 ${
                !params.category
                  ? "bg-brand-50 font-medium text-brand-700"
                  : "text-sand-700 hover:bg-sand-100"
              }`}
            >
              {t.listing.allCategories}
            </a>
          </li>
          {categories.map((c) => (
            <li key={c.id}>
              <a
                href={localePath(locale, buildHref(params, { category: c.slug }))}
                className={`block rounded-sm px-3 py-2 transition-colors duration-150 ${
                  params.category === c.slug
                    ? "bg-brand-50 font-medium text-brand-700"
                    : "text-sand-700 hover:bg-sand-100"
                }`}
              >
                {categoryName(locale, c)}
              </a>
            </li>
          ))}
        </ul>
      </div>

      {/* Price / rating / condition */}
      <form method="get" action="/products">
        {params.q ? <input type="hidden" name="q" value={params.q} /> : null}
        {params.category ? (
          <input type="hidden" name="category" value={params.category} />
        ) : null}

        <div className={sectionClass}>
          <h3 className={labelClass}>{t.listing.price}</h3>
          <div className="mt-2 flex items-center gap-2">
            <input
              type="number"
              name="minPrice"
              min={0}
              placeholder={t.listing.min}
              defaultValue={params.minPrice}
              className={inputClass}
              aria-label="Prix minimum"
            />
            <span className="text-sand-400">–</span>
            <input
              type="number"
              name="maxPrice"
              min={0}
              placeholder={t.listing.max}
              defaultValue={params.maxPrice}
              className={inputClass}
              aria-label="Prix maximum"
            />
          </div>
        </div>

        <div className={sectionClass}>
          <h3 className={labelClass}>{t.listing.rating}</h3>
          <select
            name="rating"
            defaultValue={params.rating ?? ""}
            className={selectClass}
          >
            <option value="">{t.listing.anyRating}</option>
            <option value="4">{t.listing.ratingUp(4)}</option>
            <option value="3">{t.listing.ratingUp(3)}</option>
            <option value="2">{t.listing.ratingUp(2)}</option>
          </select>
        </div>

        <div className={sectionClass}>
          <h3 className={labelClass}>{t.listing.condition}</h3>
          <select
            name="condition"
            defaultValue={params.condition ?? ""}
            className={selectClass}
          >
            <option value="">{t.listing.anyCondition}</option>
            <option value="NEW">{t.card.conditionNew}</option>
            <option value="USED">{t.card.conditionUsed}</option>
            <option value="REFURBISHED">{t.card.conditionRefurbished}</option>
          </select>
        </div>

        <button
          type="submit"
          className="h-11 w-full rounded-sm bg-brand-600 px-4 text-body font-medium text-white transition-colors duration-150 hover:bg-brand-700"
        >
          {t.listing.apply}
        </button>
      </form>
    </div>
  );
}
