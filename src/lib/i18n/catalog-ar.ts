/**
 * The catalogue, in Arabic.
 *
 * Product and category names live in the database in French, and the store has
 * no per-locale columns (the database is managed outside this repository). The
 * Arabic catalogue is therefore a translation table here, keyed by the slug,
 * which never changes when a name is edited.
 *
 * A missing entry falls back to the French name rather than to an empty label:
 * a product with no Arabic name is readable, a product with no name is not.
 * `product-names-ar.ts` holds the product entries; this file holds the shape and
 * the categories.
 */
import type { Locale } from "@/lib/i18n";
import {
  productDescriptionsAr,
  productDescriptionsFr,
  productNamesAr,
} from "./product-names-ar";

export interface Translatable {
  slug: string;
  name: string;
}

/** The seven categories the catalogue has. */
export const categoryNamesAr: Record<string, string> = {
  "jeux-et-loisirs": "ألعاب وترفيه",
  "montres-et-accessoires": "ساعات وإكسسوارات",
  "enfants-et-eveil": "أطفال وتنمية",
  sante: "صحة",
  maison: "منزل",
  telephonie: "هواتف",
  sport: "رياضة",
};

/** Category descriptions, for the category page in Arabic. */
export const categoryDescriptionsAr: Record<string, string> = {
  "jeux-et-loisirs": "ألعاب ولوازم ترفيه للبيت والعائلة، بأسعار بالدرهم.",
  "montres-et-accessoires": "ساعات وإكسسوارات أنيقة، بأسعار بالدرهم.",
  "enfants-et-eveil": "كل ما يحتاجه الطفل من ألعاب وتنمية وإكسسوارات.",
  sante: "لوازم صحية وعناية بالجسم بأسعار بالدرهم.",
  maison: "أدوات منزلية وتنظيم وديكور لبيتك.",
  telephonie: "إكسسوارات الهواتف والشواحن والسماعات.",
  sport: "لوازم رياضية ولياقة للاستعمال اليومي.",
};

/** The Arabic name of a category, or the French one when it has none yet. */
export function categoryName(locale: Locale, category: Translatable): string {
  if (locale !== "ar") return category.name;
  return categoryNamesAr[category.slug] ?? category.name;
}

export function categoryDescription(locale: Locale, category: Translatable): string | null {
  if (locale !== "ar") return null;
  return categoryDescriptionsAr[category.slug] ?? null;
}

/** The Arabic name of a product, or the French one when it has none yet. */
export function productNameAr(product: Translatable): string {
  return productNamesAr[product.slug] ?? product.name;
}

/** The product's name in the page's language. */
export function localizedProductName(locale: Locale, product: Translatable): string {
  return locale === "ar" ? productNameAr(product) : product.name;
}

/**
 * The French description of a product: the catalogue's own when it has one, the
 * written one otherwise. Never the other way round - the database stays the
 * source of truth wherever it has something to say.
 */
export function productDescriptionFr(slug: string, stored: string | null): string | null {
  const own = stored?.trim();
  // Whatever the seller wrote wins, however short: the page must show what he
  // saved in the dashboard, or editing a product would feel broken. The written
  // copy only fills a description the catalogue does not have.
  if (own) return own;
  return productDescriptionsFr[slug] ?? null;
}

/** The Arabic description of a product, or null when there is none. */
export function productDescriptionAr(slug: string): string | null {
  return productDescriptionsAr[slug] ?? null;
}

/** The name of a category in the page's language. */
export function categoryNameAr(category: Translatable): string {
  return categoryNamesAr[category.slug] ?? category.name;
}
