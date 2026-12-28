/**
 * The specifications of a product, transcribed from its supplier listing.
 *
 * Every value here is read off that product's own listing at HeroDrop or COD
 * Solutions - material, size, capacity, power, what is in the box, what it is
 * for. Nothing is inferred, nothing is rounded up, and a field that the listing
 * does not state is left out rather than guessed: an empty field renders no row.
 *
 * Two tables, keyed by slug, French and Arabic. The Arabic values are written
 * for an Arabic reader, not transliterated from the French ones.
 */
export interface ProductSpecs {
  material?: string;
  dimensions?: string;
  capacity?: string;
  power?: string;
  contents?: string;
  use?: string;
}

export type SpecKey = keyof ProductSpecs;

export const SPEC_KEYS: SpecKey[] = [
  "material",
  "dimensions",
  "capacity",
  "power",
  "contents",
  "use",
];

export const productSpecs: Record<string, ProductSpecs> = {};

export const productSpecsAr: Record<string, ProductSpecs> = {};

/** The specs for one product in the page's language, or null when none are recorded. */
export function specsFor(slug: string, locale: "fr" | "ar"): ProductSpecs | null {
  const table = locale === "ar" ? productSpecsAr : productSpecs;
  const specs = table[slug] ?? (locale === "ar" ? productSpecs[slug] : undefined);
  if (!specs) return null;
  return SPEC_KEYS.some((key) => Boolean(specs[key])) ? specs : null;
}
