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
  maxLength = 200,
): string {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (!clean) return fallback;
  if (clean.length <= maxLength) return clean;
  const cut = clean.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > maxLength * 0.6 ? cut.slice(0, lastSpace) : cut).trim()}…`;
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
      signal: AbortSignal.timeout(2500),
      next: { revalidate: 604800 },
    });
    if (!response.ok) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    return parseImageSize(bytes);
  } catch {
    return null;
  }
});
