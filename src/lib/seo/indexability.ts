import { productDescriptionsFr } from "@/lib/i18n/product-names-ar";
import { arabicDescription } from "@/lib/i18n/catalog-ar";
import { SPEC_KEYS, specsFor } from "@/lib/catalog/product-specs";

/**
 * What makes a product page worth indexing.
 *
 * A page with a name and a price alone is thin: it has nothing for a search
 * engine to match, and a catalogue full of them dilutes every page that does. A
 * page with a short description, a specification table read off the supplier
 * listing, a photo and a price is not thin - it is a complete product page - so
 * either a description of some substance or a real specification table earns the
 * page an index entry. An empty record does not.
 *
 * This predicate is read by both the page's robots tag and the sitemap, so the
 * two can never disagree, and a page becomes indexable the moment its copy lands
 * with no other change.
 */
export const MIN_DESCRIPTION_CHARS = 80;

/** Facts, not empty rows: a specification table this full is content of its own. */
export const MIN_SPEC_FACTS = 3;

/** The description a product page will actually render, in French. */
export function shownDescription(slug: string, stored: string | null | undefined): string {
  const own = stored?.trim() ?? "";
  if (own) return own;
  return productDescriptionsFr[slug] ?? "";
}

/** Whether the description alone is substantial enough to earn an index entry. */
export function hasRealDescription(slug: string, stored: string | null | undefined): boolean {
  return shownDescription(slug, stored).length >= MIN_DESCRIPTION_CHARS;
}

/** How many specification rows the French page will actually render. */
export function specFactCount(slug: string): number {
  const specs = specsFor(slug, "fr");
  if (!specs) return 0;
  return SPEC_KEYS.filter((key) => Boolean(specs[key]?.trim())).length;
}

/** Whether the French page has enough of its own content to be indexed. */
export function isIndexable(slug: string, stored: string | null | undefined): boolean {
  return hasRealDescription(slug, stored) || specFactCount(slug) >= MIN_SPEC_FACTS;
}

/**
 * Whether the Arabic page has copy of its own to index.
 *
 * The Arabic page falls back to the French description when no Arabic one has
 * been written, which is right for the reader and wrong for a search engine: the
 * page would be a second copy of the French one under a different URL. So the
 * Arabic URL is indexable only once its own Arabic description exists, and it
 * becomes indexable with no other change the moment that is written.
 */
export function hasArabicDescription(slug: string): boolean {
  return (arabicDescription(slug)?.trim().length ?? 0) >= MIN_DESCRIPTION_CHARS;
}

export function isArabicIndexable(slug: string, stored: string | null | undefined): boolean {
  return isIndexable(slug, stored) && hasArabicDescription(slug);
}
