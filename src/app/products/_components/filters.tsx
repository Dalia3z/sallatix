import Link from "next/link";
import { t } from "@/lib/i18n";

export interface FilterParams {
  q?: string;
  category?: string;
  minPrice?: string;
  maxPrice?: string;
  rating?: string;
  condition?: string;
}

const inputClass =
  "w-full rounded-lg border border-brand-200 bg-surface px-3 py-2 text-sm text-brand-950 outline-none focus:border-brand-500";
const selectClass =
  "mt-2 w-full rounded-lg border border-brand-200 bg-surface px-3 py-2 text-sm text-brand-950 outline-none focus:border-brand-500";
const sectionClass = "mb-5";
const labelClass =
  "block text-xs font-semibold uppercase tracking-wide text-brand-900/75";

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
  params,
  categories,
}: {
  params: FilterParams;
  categories: { id: string; name: string; slug: string }[];
}) {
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
        <h2 className="text-sm font-semibold text-brand-950">{t.listing.filters}</h2>
        {activeCount > 0 ? (
          <Link
            href="/products"
            className="text-xs font-medium text-brand-600 hover:text-brand-700"
          >
            {t.listing.clearAll}
          </Link>
        ) : null}
      </div>

      {/* Categories */}
      <div className={`${sectionClass} mt-4`}>
        <h3 className={labelClass}>{t.listing.category}</h3>
        <ul className="mt-2 space-y-1 text-sm">
          <li>
            <Link
              href={buildHref(params, { category: undefined })}
              className={`block rounded-lg px-3 py-1.5 ${
                !params.category
                  ? "bg-brand-50 font-medium text-brand-700"
                  : "text-brand-900/75 hover:bg-brand-50"
              }`}
            >
              {t.listing.allCategories}
            </Link>
          </li>
          {categories.map((c) => (
            <li key={c.id}>
              <Link
                href={buildHref(params, { category: c.slug })}
                className={`block rounded-lg px-3 py-1.5 ${
                  params.category === c.slug
                    ? "bg-brand-50 font-medium text-brand-700"
                    : "text-brand-900/75 hover:bg-brand-50"
                }`}
              >
                {c.name}
              </Link>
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
            <span className="text-brand-900/40">–</span>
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
          className="w-full rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          {t.listing.apply}
        </button>
      </form>
    </div>
  );
}
