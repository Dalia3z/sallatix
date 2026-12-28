import { productDescriptionsAr, productDescriptionsFr } from "@/lib/i18n/product-names-ar";

/**
 * What makes a product page worth indexing.
 *
 * A product page whose only text is a name and a price is a thin page: it has
 * nothing for a search engine to match, and a catalogue full of them dilutes
 * every page that does. So a live product is indexable only once it carries a
 * real description - the seller's own if it is substantial, otherwise the copy
 * written for it. The moment a description lands, the page becomes indexable
 * with no other change: this predicate is read by both the page's robots tag and
 * the sitemap, so the two can never disagree.
 */
export const MIN_DESCRIPTION_CHARS = 120;

/** The description a product page will actually render, in French. */
export function shownDescription(slug: string, stored: string | null | undefined): string {
  const own = stored?.trim() ?? "";
  if (own) return own;
  return productDescriptionsFr[slug] ?? "";
}

/** Whether that description is substantial enough to earn an index entry. */
export function hasRealDescription(slug: string, stored: string | null | undefined): boolean {
  return shownDescription(slug, stored).length >= MIN_DESCRIPTION_CHARS;
}

/**
 * Whether the Arabic page has copy of its own to index.
 *
 * The Arabic page falls back to the French description when no Arabic one has
 * been written, which is right for the reader and wrong for a search engine: the
 * page would be a second copy of the French one under a different URL. So the
 * Arabic URL is indexable, and listed in the sitemap, only once its own
 * description exists. The moment it is written the page becomes indexable with
 * no other change.
 */
export function hasArabicDescription(slug: string): boolean {
  return (productDescriptionsAr[slug]?.trim().length ?? 0) >= MIN_DESCRIPTION_CHARS;
}
