# The catalogue listing and the edge cache

Written after an attempt on 30 Dec 2026 that was measured, found to break a
buyer path, and reverted. Read this before trying again.

## The problem

`/products` and `/ar/products` read their filters from the query string, so Next
renders them per request and stamps the response `private, no-cache, no-store`.
The CDN reports MISS every time, and the first visitor after a quiet spell pays
the whole render: about 2.9s measured overnight, against 0.2s once warm. The
product pages had the same shape of problem and were fixed by prerendering the
catalogue; the listing is the one page left.

What does **not** work, all measured on production:

- `headers()` in `next.config.ts`. The home pages took the header; `/products`
  did not, because Next sets its own `Cache-Control` on a dynamic response after
  the config headers are applied.
- Middleware writing `Cache-Control` after the route answers. Same result.
- Middleware writing `Vercel-CDN-Cache-Control`, which Vercel reads for its own
  cache. No effect either: still `private, no-store`, still MISS.

## The split that was tried, and what it gave

`/products` renders the listing with an empty filter set and no request data at
all, so it is prerendered. Any listing URL carrying a query is rewritten by
middleware to `/lister`, which is dynamic and renders the same component with
the filters. The component moved to `src/app/_catalog/catalog-page.tsx` so both
routes render the same view.

Measured while it was live:

- `/products` and `/ar/products`: `x-nextjs-prerender: 1`, `x-vercel-cache:
  PRERENDER`, 0.36s cold at the edge, 0.13s on the next request.
- Filtered URLs, direct or pasted: correct results, identical to the snapshots
  taken before the change (`?q=moustiquaire` 2 items, `?category=sante&minPrice=100`
  108, `?sort=price-asc&page=2` 12, `/ar/products?q=lampe` 12).
- The signed-in header renders on the prerendered page from `/api/session`, and
  the cart badge shows "Panier, 1 article" for a guest with a cart. Caching the
  HTML does not break either, because the shell holds no per-user data.

## Why it was reverted

A click. Clicking a filter navigates client-side to `/products?category=…`; the
router requests the RSC payload for `/products`, middleware rewrites it to
`/lister`, and the client still painted the unfiltered page it already had. The
URL said `category=jeux-et-loisirs`, the body said "567 produits" and showed the
general catalogue, where the server returns the 9 products of that category. A
filter that silently does nothing is worse than a slow page.

## Two ways forward

1. Point the filter, sort and pagination links at the dynamic route directly
   (`/lister?…`), so the client navigates there itself instead of relying on a
   rewrite for the RSC request.
2. Give the filtered view its own URL and let `/products` be the static page.

Either changes the address a buyer sees for a filtered listing, which is a
product decision, not only a technical one. Whatever is chosen, verify by
clicking the filters in a real browser, not only by fetching the URLs: that is
exactly the gap that let the first version through.

## Smaller facts worth keeping

- Staff accounts cannot hold a cart (`errors.staffCart`), so the cart badge has
  to be checked as a guest.
- Builds on this project took 6-9 minutes during that night, queue included.
- Prerendering the catalogue in both languages is ~1100 pages and about 90s of
  build.
