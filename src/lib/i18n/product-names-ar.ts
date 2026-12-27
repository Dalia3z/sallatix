/**
 * The products, in Arabic, keyed by slug.
 *
 * The catalogue lives in the database in French and has no per-locale column, so
 * the Arabic name of a product is a translation entry here. The slug is the key
 * because a slug never changes when a name is edited.
 *
 * Written in batches; a product with no entry yet keeps its French name, which
 * is readable in an Arabic page rather than an empty card.
 */
export const productNamesAr: Record<string, string> = {};

/**
 * Arabic descriptions, for the products that are sold first.
 *
 * Same rule: a product with no entry shows its French description, and the
 * product page hides the block when there is none at all.
 */
export const productDescriptionsAr: Record<string, string> = {};
