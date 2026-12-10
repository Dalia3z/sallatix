import Link from "next/link";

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
  "block text-xs font-semibold uppercase tracking-wide text-brand-900/50";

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
        <h2 className="text-sm font-semibold text-brand-950">Filters</h2>
        {activeCount > 0 ? (
          <Link
            href="/products"
            className="text-xs font-medium text-brand-600 hover:text-brand-700"
          >
            Clear all
          </Link>
        ) : null}
      </div>

      {/* Categories */}
      <div className={`${sectionClass} mt-4`}>
        <h3 className={labelClass}>Category</h3>
        <ul className="mt-2 space-y-1 text-sm">
          <li>
            <Link
              href={buildHref(params, { category: undefined })}
              className={`block rounded-lg px-3 py-1.5 ${
                !params.category
                  ? "bg-brand-50 font-medium text-brand-700"
                  : "text-brand-900/70 hover:bg-brand-50"
              }`}
            >
              All categories
            </Link>
          </li>
          {categories.map((c) => (
            <li key={c.id}>
              <Link
                href={buildHref(params, { category: c.slug })}
                className={`block rounded-lg px-3 py-1.5 ${
                  params.category === c.slug
                    ? "bg-brand-50 font-medium text-brand-700"
                    : "text-brand-900/70 hover:bg-brand-50"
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
          <h3 className={labelClass}>Price (MAD)</h3>
          <div className="mt-2 flex items-center gap-2">
            <input
              type="number"
              name="minPrice"
              min={0}
              placeholder="Min"
              defaultValue={params.minPrice}
              className={inputClass}
              aria-label="Minimum price"
            />
            <span className="text-brand-900/40">–</span>
            <input
              type="number"
              name="maxPrice"
              min={0}
              placeholder="Max"
              defaultValue={params.maxPrice}
              className={inputClass}
              aria-label="Maximum price"
            />
          </div>
        </div>

        <div className={sectionClass}>
          <h3 className={labelClass}>Rating</h3>
          <select
            name="rating"
            defaultValue={params.rating ?? ""}
            className={selectClass}
          >
            <option value="">Any rating</option>
            <option value="4">4★ &amp; up</option>
            <option value="3">3★ &amp; up</option>
            <option value="2">2★ &amp; up</option>
          </select>
        </div>

        <div className={sectionClass}>
          <h3 className={labelClass}>Condition</h3>
          <select
            name="condition"
            defaultValue={params.condition ?? ""}
            className={selectClass}
          >
            <option value="">Any condition</option>
            <option value="NEW">New</option>
            <option value="USED">Used</option>
            <option value="REFURBISHED">Refurbished</option>
          </select>
        </div>

        <button
          type="submit"
          className="w-full rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          Apply filters
        </button>
      </form>
    </div>
  );
}
