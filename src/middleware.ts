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

  // Keep the query string on the way through, so a filtered listing survives.
  if (search && pathname === "/ar") {
    const url = request.nextUrl.clone();
    url.pathname = "/ar";
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/"],
};
