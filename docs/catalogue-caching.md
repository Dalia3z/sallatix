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

## A price change purges every page that shows a price

Added 1 Jan 2027, after the store quoted two prices for the same article at
once: the baby swing read 265 DH in the home page's Enfants row and 295 DH on
its own product page.

A prerendered page holds the price it was built with. Nothing was telling the
home pages, the rayons, the listing or the gift collection that a price had
changed, so each of them kept its own copy until its revalidate window ran out.
A seller's save refreshed only the product page; the repricing and promo routes
refreshed everything in one `revalidatePath("/", "layout")` and left the rest to
chance. During a bulk run, 217 of 551 articles were quoted at their old price on
at least one surface.

The rule now: every write that changes a price or what is on sale calls
`revalidateCatalogue()` from `src/lib/catalog/revalidate.ts`, which

- clears the in-process listing cache, so a page that regenerates during the
  purge does not rebuild itself from a list that still holds the old price;
- revalidates both home pages, both listings, both category indexes, every
  rayon and every rayon page (`/categories/[slug]`, with the `page` type, which
  covers the dynamic segment), the gift collection and the sitemap;
- revalidates the product page of each slug the write touched, in both
  languages.

The revalidate window on those pages is 60s rather than 300s. That is the
backstop, not the mechanism: a write that goes through the application is
consistent at once, and a write that lands in the database some other way (a
script, a direct edit) is visible within a minute instead of five.

## The listing, cached: what shipped on 2 Jan 2027

The split above was tried again, this time without a rewrite for the pages the
buyer clicks, and it holds. `/products` and `/ar/products` render page one with
nothing read from the request, so they are prerendered and served from the edge;
`/products/page/<n>` is page n as a path segment; `/products/filtres` is the
filtered, sorted, paginated view, rendered per request, and the middleware
rewrites a filtered `/products?…` onto it so every URL that already existed
keeps its address.

Measured on production, first request after twelve idle minutes:

| page | before | after |
| --- | --- | --- |
| `/products` | 5.12s, `private, no-store`, MISS | 1.15s, `public, max-age=60, swr=600`, STALE |
| `/ar/products` | 0.23s on a warm instance, `no-store`, MISS | 0.23s, prerendered, STALE |
| `/categories/maison` | 0.89s | 0.33s |
| `/` | 0.23s | 0.10s |

A second later, all four are `x-vercel-cache: HIT` at 0.21–0.24s. A URL with a
campaign tag (`?utm_source=…`) is a HIT on the cached page, which is the point:
paid traffic lands there.

Two things that decided the shape, both measured:

1. **A filtered listing is the same path with a different query string, and the
   router will not fetch it.** Clicking a category filter moved the address to
   `?category=maison` and left the 551-product page on screen: the segment was
   already in the client cache, so nothing was requested. The RSC request a real
   click makes is rewritten correctly; the click never made one. The filter and
   sort controls are plain links now (`src/app/(fr)/products/_components/
   filters.tsx`, `sort-control.tsx`), so the click asks the server for the
   address it names. Prefetching a filtered URL was worse still: the prefetch of
   a rewritten address returns the tree of the route before the rewrite.
2. **`?page=` had to become a path segment**, or the first page would have been
   dynamic again for anyone who asked for the second. Old links 308 to
   `/products/page/<n>`, the same way the rayons already do it.

Still true, and worth knowing before touching this again: `/products/page/<n>`
is rendered per request, exactly like `/categories/<slug>/page/<n>`, which has
been that way since it shipped. Only page one is cached. If pagination ever
matters for paid traffic, that is the next thing to look at.

`revalidateCatalogue()` purges the new `/page/<n>` routes as well, so a price
change still rebuilds every surface that shows a price.
