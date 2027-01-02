import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE } from "@/lib/i18n";

/**
 * Remember the language between visits.
 *
 * The two languages are two sets of routes, not a preference stored on the
 * server, so nothing needs rewriting. The one thing a route cannot know is which
 * language a returning visitor reads: the cookie the switcher writes answers
 * that, and it is honoured on the bare home page only. Every other URL is taken
 * at its word — a French link is French, an /ar link is Arabic — so nobody can
 * be trapped in the language they once tried.
 */
/**
 * The query parameters that narrow the catalogue. A listing URL carrying any of
 * them is rendered per request; one carrying none of them is the cached page.
 * Anything else on the query string - a campaign tag, for instance - does not
 * change what the page shows, so it must not cost the cache.
 */
const LISTING_FILTER_KEYS = [
  "q",
  "category",
  "minPrice",
  "maxPrice",
  "rating",
  "condition",
  "sort",
] as const;

export function middleware(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;

  if (pathname === "/" && request.cookies.get(LOCALE_COOKIE)?.value === "ar") {
    const url = request.nextUrl.clone();
    url.pathname = "/ar";
    return NextResponse.redirect(url);
  }

  // A category's later pages used to live on the query string. They are path
  // segments now, so the category itself can be cached; send the old URLs there
  // permanently rather than serving the same products on two addresses.
  const legacyPage = pathname.match(/^(\/ar)?\/categories\/([^/]+)\/?$/);
  if (legacyPage) {
    const raw = request.nextUrl.searchParams.get("page");
    const page = Number(raw ?? "");
    if (Number.isInteger(page) && page > 1) {
      const url = request.nextUrl.clone();
      url.pathname = `${legacyPage[1] ?? ""}/categories/${legacyPage[2]}/page/${page}`;
      url.search = "";
      return NextResponse.redirect(url, 308);
    }
  }

  // `/index` is a habit, not a page. The French store answered it with the home
  // page while the Arabic one answered 404, so the same address behaved
  // differently in the two languages. Both now land on their own home page.
  if (pathname === "/index" || pathname === "/ar/index") {
    const url = request.nextUrl.clone();
    url.pathname = pathname === "/index" ? "/" : "/ar";
    url.search = "";
    return NextResponse.redirect(url, 308);
  }

  // The catalogue listing, cached at the edge for its unfiltered view only.
  //
  // `/products` renders the first page of the catalogue with nothing read from
  // the request, which is what lets Next prerender it and the CDN serve it: a
  // buyer arriving from an ad on a cold cache waits for a cache hit instead of
  // a cold function and a cold database. A filtered view really does depend on
  // the query string, so it is rendered per request, and it is rewritten onto
  // its own route. The address a buyer sees does not change: `/products?q=…`
  // stays `/products?q=…`, whether it was typed, shared, crawled or clicked.
  //
  // `/products?page=2` becomes a path segment for the same reason the rayons
  // did: a page number on the query string would make the listing dynamic again
  // for every visitor who wants the second page.
  const listing = pathname.match(/^(\/ar)?\/products\/?$/);
  if (listing) {
    const prefix = listing[1] ?? "";
    const params = request.nextUrl.searchParams;
    const filtered = LISTING_FILTER_KEYS.some((key) => Boolean(params.get(key)));
    if (filtered) {
      const url = request.nextUrl.clone();
      url.pathname = `${prefix}/products/filtres`;
      return NextResponse.rewrite(url);
    }
    const rawPage = params.get("page");
    if (rawPage != null) {
      const page = Number(rawPage);
      const url = request.nextUrl.clone();
      url.searchParams.delete("page");
      url.pathname =
        Number.isInteger(page) && page > 1
          ? `${prefix}/products/page/${page}`
          : `${prefix}/products`;
      return NextResponse.redirect(url, 308);
    }
  }

  // Keep the query string on the way through, so a filtered listing survives.
  if (search && pathname === "/ar") {
    const url = request.nextUrl.clone();
    url.pathname = "/ar";
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/index",
    "/ar/index",
    "/categories/:path*",
    "/ar/categories/:path*",
    "/products",
    "/ar/products",
  ],
};
