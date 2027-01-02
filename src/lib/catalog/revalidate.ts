import { revalidatePath } from "next/cache";
import { clearPublicProductListCache } from "./queries";

/**
 * One price, one moment: every surface that shows a price is refreshed together.
 *
 * The catalogue pages are prerendered and served from the edge, which is what
 * makes them fast and also what lets two of them disagree. A price written to
 * the database does not reach a page that is already built: the product page
 * was revalidated on save while the home page, the rayons and the listing kept
 * the price they were built with, so the same article showed 265 DH in one
 * place and 295 DH in another until each page's five-minute window expired.
 * A buyer reads that as a shop that does not know its own prices.
 *
 * The price a buyer is charged is decided in one place, `resolveUnitPriceMinor`,
 * and read from one place, the product record. This module is the second half
 * of that rule: whatever writes a price tells every surface to re-read it, in
 * both languages, in the same call.
 *
 * `revalidatePath("/categories/[slug]", "page")` refreshes every page under a
 * dynamic segment, which is what the rayons and their pagination need; passing
 * a literal slug would only refresh that one rayon.
 */
const PRICE_PATHS = [
  "/",
  "/ar",
  "/products",
  "/ar/products",
  "/categories",
  "/ar/categories",
  "/cadeaux-de-fin-d-annee",
  "/ar/cadeaux-de-fin-d-annee",
  "/sitemap.xml",
] as const;

const PRICE_SEGMENTS = [
  "/categories/[slug]",
  "/ar/categories/[slug]",
  "/categories/[slug]/page/[page]",
  "/ar/categories/[slug]/page/[page]",
  // The listing's own pagination, now a path segment so the first page of the
  // catalogue can be cached at the edge. The filtered listing is rendered per
  // request and needs no purge; it reads the catalogue every time.
  "/products/page/[page]",
  "/ar/products/page/[page]",
] as const;

/**
 * Refresh every price-bearing surface.
 *
 * Pass the slug (or slugs) whose price or availability changed so their own
 * pages are rebuilt too. Without a slug the catalogue surfaces are refreshed
 * and no product page is touched, which is the right call when nothing about a
 * single product changed.
 */
export function revalidateCatalogue(slugs: string | string[] | null = null): void {
  // Before the pages are rebuilt, not after: a page that regenerates in the
  // meantime must not be handed the list this cache is still holding.
  clearPublicProductListCache();
  for (const path of PRICE_PATHS) revalidatePath(path);
  for (const segment of PRICE_SEGMENTS) revalidatePath(segment, "page");
  const list = slugs == null ? [] : Array.isArray(slugs) ? slugs : [slugs];
  for (const slug of list) {
    if (!slug) continue;
    revalidatePath(`/products/${slug}`);
    revalidatePath(`/ar/products/${slug}`);
  }
}
