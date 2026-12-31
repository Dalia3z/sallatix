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

  // Keep the query string on the way through, so a filtered listing survives.
  if (search && pathname === "/ar") {
    const url = request.nextUrl.clone();
    url.pathname = "/ar";
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/index", "/ar/index", "/categories/:path*", "/ar/categories/:path*"],
};
