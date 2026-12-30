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
 * The catalogue listing, at the edge.
 *
 * /products reads its filters from the query string, so Next renders it per
 * request and stamps the response `private, no-store`: no edge cache, and the
 * first visitor after a quiet spell paid the whole render (2.9s measured) for a
 * page that is the same for everybody. `headers()` in next.config cannot win
 * that argument for a dynamic route, but middleware can: this header is written
 * on the way out, after the route has had its say.
 *
 * Nothing in that HTML is per-user. The cart count and the account link come
 * from /api/session in the browser, which is why the shell was built without
 * reading the session in the first place.
 */
const CACHEABLE_LISTING = /^\/(ar\/)?products\/?$/;
const LISTING_CACHE = "public, max-age=30, s-maxage=60, stale-while-revalidate=3600";
/**
 * Vercel reads this one for its own cache, separately from `Cache-Control`.
 * Next rewrites `Cache-Control` on a dynamic response after middleware has had
 * its say, which is why the header above never reached the client; this name is
 * not one Next knows about, so it survives.
 */
const LISTING_CDN_CACHE = "s-maxage=60, stale-while-revalidate=3600";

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

  // Keep the query string on the way through, so a filtered listing survives.
  if (search && pathname === "/ar") {
    const url = request.nextUrl.clone();
    url.pathname = "/ar";
    const rewritten = NextResponse.rewrite(url);
    if (CACHEABLE_LISTING.test(pathname)) {
      rewritten.headers.set("Cache-Control", LISTING_CACHE);
      rewritten.headers.set("Vercel-CDN-Cache-Control", LISTING_CDN_CACHE);
    }
    return rewritten;
  }

  const response = NextResponse.next();
  if (CACHEABLE_LISTING.test(pathname)) {
    response.headers.set("Cache-Control", LISTING_CACHE);
    response.headers.set("Vercel-CDN-Cache-Control", LISTING_CDN_CACHE);
  }
  return response;
}

export const config = {
  matcher: [
    "/",
    "/products",
    "/ar/products",
    "/categories/:path*",
    "/ar/categories/:path*",
  ],
};
