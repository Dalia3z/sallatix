import { absoluteUrl } from "@/lib/site-url";

/**
 * The card image for pages that have no picture of their own: the home, the
 * category indexes, the editorial pages.
 *
 * The 1920x800 desktop hero, committed under /hero, so it is on our own domain
 * and cannot depend on an image host a crawler may not reach. Real dimensions
 * are declared, because an unfurler lays the card out before it downloads the
 * file.
 */
export const SITE_SOCIAL_IMAGE = {
  url: absoluteUrl("/hero/moroccan-marketplace-desktop.webp"),
  width: 1920,
  height: 800,
  alt: "Sallatix – boutique en ligne au Maroc",
} as const;

/** The openGraph/twitter pair every page inherits, overridden by its own photo. */
export function siteSocial() {
  return {
    images: [{ ...SITE_SOCIAL_IMAGE }],
    twitter: {
      card: "summary_large_image" as const,
      images: [SITE_SOCIAL_IMAGE.url],
    },
  };
}
