import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE } from "@/lib/i18n";
import {
  ATTRIBUTION_COOKIE,
  ATTRIBUTION_MAX_AGE_SECONDS,
  describeVisit,
  encodeAttribution,
} from "@/lib/attribution";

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

/**
 * The first page view of a visit, recorded once.
 *
 * Every order has to be able to say where its buyer came from, and the answer is
 * only available at the moment the visitor arrives: the campaign tag is on the
 * landing URL, the referring page is on the first request's `Referer` header,
 * and both are gone by the time the visitor reaches the checkout several pages
 * later. So the first request that carries no attribution cookie gets one,
 * written from what that request itself says. The checkout copies it onto the
 * order, which is what keeps the source attached to a guest with no session.
 *
 * Only the first visit is recorded. A visitor who arrives from Instagram, leaves
 * and returns a week later from a Google search keeps Instagram, because that is
 * the channel that found him; a last-touch record would credit whichever link he
 * happened to click before ordering. The record expires with the cookie, after
 * the 90 days Google Analytics also uses.
 */
function firstTouch(request: NextRequest): string | null {
  if (request.cookies.get(ATTRIBUTION_COOKIE)?.value) return null;
  return encodeAttribution(
    describeVisit({
      pathname: request.nextUrl.pathname,
      search: request.nextUrl.search,
      referrer: request.headers.get("referer"),
      host: request.headers.get("host"),
    }),
  );
}

/** Attach the first-touch cookie to whichever response leaves the middleware. */
function withAttribution(response: NextResponse, record: string | null): NextResponse {
  if (record) {
    response.cookies.set(ATTRIBUTION_COOKIE, record, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: ATTRIBUTION_MAX_AGE_SECONDS,
    });
  }
  return response;
}

export function middleware(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;
  const record = firstTouch(request);

  if (pathname === "/" && request.cookies.get(LOCALE_COOKIE)?.value === "ar") {
    const url = request.nextUrl.clone();
    url.pathname = "/ar";
    return withAttribution(NextResponse.redirect(url), record);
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
      return withAttribution(NextResponse.redirect(url, 308), record);
    }
  }

  // `/index` is a habit, not a page. The French store answered it with the home
  // page while the Arabic one answered 404, so the same address behaved
  // differently in the two languages. Both now land on their own home page.
  if (pathname === "/index" || pathname === "/ar/index") {
    const url = request.nextUrl.clone();
    url.pathname = pathname === "/index" ? "/" : "/ar";
    url.search = "";
    return withAttribution(NextResponse.redirect(url, 308), record);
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
      return withAttribution(NextResponse.rewrite(url), record);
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
      return withAttribution(NextResponse.redirect(url, 308), record);
    }
  }

  // Keep the query string on the way through, so a filtered listing survives.
  if (search && pathname === "/ar") {
    const url = request.nextUrl.clone();
    url.pathname = "/ar";
    return withAttribution(NextResponse.rewrite(url), record);
  }

  return withAttribution(NextResponse.next(), record);
}

export const config = {
  /**
   * Every page, both languages, so the first page view of a visit is the one
   * that gets recorded wherever the visitor lands. API routes, the Next build
   * output and static files are skipped: they are not pages, and a cookie set on
   * an image response would be a wasted invocation.
   */
  matcher: [
    "/((?!api/|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|avif|ico|txt|xml|woff|woff2|css|js|map)$).*)",
  ],
};
