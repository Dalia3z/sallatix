import type { Locale } from "@/lib/i18n";
import { getT } from "@/lib/i18n";
import { SPEC_KEYS, specsFor } from "@/lib/catalog/product-specs";

/**
 * The specification table under a product's photo and price.
 *
 * A definition list, not a paragraph: it is the same facts in both languages,
 * it scans in a second on a phone, and it gives the page real, specific text
 * that a search engine can read even when the description is short. Spacing uses
 * logical properties, so it lays out correctly in Arabic without a second set of
 * classes.
 */
export function ProductSpecs({ slug, locale = "fr" }: { slug: string; locale?: Locale }) {
  const specs = specsFor(slug, locale);
  if (!specs) return null;
  const t = getT(locale);

  return (
    <section className="mt-8 rounded-md border border-sand-200 bg-surface p-4 md:p-5">
      <h2 className="font-display text-body font-semibold tracking-tight text-ink">
        {t.product.specsTitle}
      </h2>
      <dl className="mt-3 grid gap-2 text-body sm:grid-cols-2">
        {SPEC_KEYS.map((key) => {
          const value = specs[key];
          if (!value) return null;
          return (
            <div key={key} className="flex gap-2">
              <dt className="shrink-0 text-sand-600">{t.product.specs[key]}</dt>
              <dd className="text-ink">{value}</dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
