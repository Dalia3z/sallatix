import { absoluteUrl } from "@/lib/site-url";

/**
 * The card image for pages that have no picture of their own: the home, the
 * category indexes, the editorial pages.
 *
 * A 1200x630 JPEG cut from the desktop hero, committed under /hero, so it is on
 * our own domain and cannot depend on an image host a crawler may not reach.
 * JPEG on purpose: WhatsApp drops WebP previews often enough that a shared site
 * link can arrive with no picture at all, and this is the image most of his
 * links carry. The page itself keeps the WebP hero. Real dimensions are
 * declared, because an unfurler lays the card out before it downloads the file.
 */
export const SITE_SOCIAL_IMAGE = {
  url: absoluteUrl("/hero/social-card.jpg"),
  width: 1200,
  height: 630,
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
