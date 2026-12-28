import type { Metadata } from "next";
import { absoluteUrl } from "@/lib/site-url";

/**
 * The canonical and the hreflang trio for a static page, from its French path.
 *
 * The Arabic page under /ar is the twin of the French one, and the French page
 * is the x-default. Kept in one place so a page cannot ship with a canonical but
 * no hreflang, which is the state six of these pages were in: their Arabic twins
 * declared the pair and the French ones declared nothing, so the two language
 * trees disagreed about which URL is canonical.
 */
export function pageAlternates(path: string): Metadata["alternates"] {
  const fr = absoluteUrl(path);
  const ar = absoluteUrl(path === "/" ? "/ar" : `/ar${path}`);
  return {
    canonical: fr,
    languages: { "fr-MA": fr, "ar-MA": ar, "x-default": fr },
  };
}
