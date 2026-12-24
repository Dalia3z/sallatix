/**
 * The one place the storefront's language is chosen.
 *
 * The store speaks French: the catalogue is written in French, the legal pages
 * are French, and the chrome now follows. To change that, add a dictionary with
 * the same shape as `fr` in this folder, add it to `dictionaries`, and change
 * `LOCALE`. Nothing in a component names a language.
 *
 * What a second language still needs, beyond a dictionary:
 *  - the long-form pages (CGV, confidentialité, livraison, retours) are written
 *    prose, not labels; each needs its own translated page body;
 *  - catalogue data (product names, categories, descriptions) lives in the
 *    database and would need a translated column or a per-locale table;
 *  - `formatMinorUnits` takes a locale for number and currency formatting.
 */
import { fr, type Dictionary } from "./fr";

export const LOCALE = "fr" as const;

export type Locale = "fr";

export const dictionaries: Record<Locale, Dictionary> = {
  fr,
};

/** The active dictionary. Read strings from here, never inline them. */
export const t: Dictionary = dictionaries[LOCALE];

/** BCP-47 tag for <html lang> and Intl. */
export const htmlLang = "fr-MA";

/** Number and currency formatting locale. */
export const numberLocale = "fr-MA";

export type { Dictionary };
