/**
 * The one place the storefront's language is chosen.
 *
 * The store speaks French by default and Arabic under /ar. Nothing in a
 * component names a language: a component asks for the dictionary of the locale
 * it was handed (`getT(locale)` on the server, `useT()` in a client component)
 * and reads its strings from there.
 *
 * Why an explicit locale instead of reading a header or a cookie: the catalogue
 * pages are rendered once and cached at the edge, and a page that reads a
 * request header cannot be cached. The locale is therefore a constant of the
 * route — `fr` for the routes as they are, `ar` for everything under /ar — and
 * every component below the route is handed that constant.
 *
 * Still not in the dictionaries: long-form legal prose (the CGV, the privacy
 * policy, the delivery and returns pages are written pages, not labels) and
 * catalogue data (product names, categories, descriptions), which live in the
 * database and are translated in `catalog-ar.ts`.
 */
import { ar } from "./ar";
import { fr, type Dictionary } from "./fr";

export type Locale = "fr" | "ar";

export const LOCALES: Locale[] = ["fr", "ar"];

export const DEFAULT_LOCALE: Locale = "fr";

export const dictionaries: Record<Locale, Dictionary> = { fr, ar };

/** The dictionary for a locale. */
export function getT(locale: Locale = DEFAULT_LOCALE): Dictionary {
  return dictionaries[locale] ?? dictionaries[DEFAULT_LOCALE];
}

/** BCP-47 tag for <html lang> and Intl. */
export function htmlLang(locale: Locale = DEFAULT_LOCALE): string {
  return locale === "ar" ? "ar-MA" : "fr-MA";
}

/** Number and currency formatting locale. */
export function numberLocale(locale: Locale = DEFAULT_LOCALE): string {
  return locale === "ar" ? "ar-MA" : "fr-MA";
}

/** Writing direction for <html dir> and the layout wrappers. */
export function direction(locale: Locale = DEFAULT_LOCALE): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}

/** The cookie that remembers the visitor's choice between visits. */
export const LOCALE_COOKIE = "sallatix_lang";

/** The locale a pathname belongs to. */
export function localeFromPathname(pathname: string): Locale {
  const path = pathname || "/";
  return path === "/ar" || path.startsWith("/ar/") ? "ar" : "fr";
}

/** The same path with the /ar prefix removed. */
export function stripLocale(pathname: string): string {
  const path = pathname || "/";
  if (path === "/ar") return "/";
  if (path.startsWith("/ar/")) return path.slice(3);
  return path;
}

/**
 * A path in a given language. The French path is the path itself, so no French
 * URL changes; the Arabic one is the same path under /ar.
 */
export function localePath(locale: Locale, path: string): string {
  if (!path) return path;
  if (/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(path)) return path;
  const absolute = path.startsWith("/") ? path : `/${path}`;
  const bare = stripLocale(absolute);
  if (locale !== "ar") return bare;
  return bare === "/" ? "/ar" : `/ar${bare}`;
}

/** The alternate language of a path, for the switcher and for hreflang. */
export function alternatePath(locale: Locale, path: string): string {
  return localePath(locale === "ar" ? "fr" : "ar", path);
}

export type { Dictionary };
