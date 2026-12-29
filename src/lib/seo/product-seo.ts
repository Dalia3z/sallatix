import { cache } from "react";
import { absoluteUrl } from "@/lib/site-url";
import { parseImageSize, type ImageSize } from "@/lib/seo/image-size";

/**
 * Helpers for the per-product link preview.
 *
 * A product link shared into WhatsApp, Facebook or X is unfurled from the page's
 * Open Graph tags. Without them the card shows the site-wide title and
 * description, which tells a buyer nothing about the thing they were sent.
 */

/** Absolute URL for a stored image, whether the key is a full URL or a site path. */
export function productImageUrl(objectKey: string): string {
  const key = objectKey.trim();
  if (/^https?:\/\//i.test(key)) return key;
  return absoluteUrl(key.startsWith("/") ? key : `/${key}`);
}

/** Product copy flattened into a single line, trimmed to a preview-sized length. */
export function productMetaDescription(
  text: string | null | undefined,
  fallback: string,
  maxLength = 150,
): string {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (!clean) return fallback;
  if (clean.length <= maxLength) return clean;
  // Cut at a word boundary and end the sentence there. Google truncates around
  // 155 characters and does its own ellipsis, so a "…" written here only spends
  // one of the characters on something the search engine will draw itself.
  const cut = clean.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(" ");
  const trimmed = (lastSpace > maxLength * 0.6 ? cut.slice(0, lastSpace) : cut)
    .trim()
    .replace(/[,;:.\u060C-]$/, "");
  return trimmed;
}

/**
 * Width and height of a remote image, read from its header bytes.
 *
 * Cached per request (React `cache`) and per deployment instance, so a page view
 * costs at most one small ranged request per image URL. Any failure returns null
 * and the caller leaves the dimension tags off rather than declaring a guess.
 */
export const probeImageSize = cache(async (url: string): Promise<ImageSize | null> => {
  try {
    const response = await fetch(url, {
      headers: { Range: "bytes=0-65535" },
      // Short on purpose. This runs inside the page render, so a slow image host
      // is charged to the buyer: at 2.5s a stalled probe was most of a cold
      // product render. R2 answers a ranged read in about 400ms, and a probe
      // that misses only costs the og:image width/height tags, never the page.
      signal: AbortSignal.timeout(900),
      next: { revalidate: 604800 },
    });
    if (!response.ok) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    return parseImageSize(bytes);
  } catch {
    return null;
  }
});
