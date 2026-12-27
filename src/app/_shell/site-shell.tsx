import localFont from "next/font/local";
import { Suspense } from "react";
import { LocaleProvider } from "@/components/locale-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteChrome } from "@/components/site-chrome";
import { TopProgressBar } from "@/components/top-progress-bar";
import { listNavCategories } from "@/lib/catalog/queries";
import { categoryName } from "@/lib/i18n/catalog-ar";
import { direction, htmlLang, type Locale } from "@/lib/i18n";
import { organizationJsonLd, serializeJsonLd, websiteJsonLd } from "@/lib/seo/structured-data";
import "@/app/globals.css";

/**
 * The two faces, served from this deployment and from nowhere else.
 *
 * They are files in `src/app/fonts`, not a call to a font CDN: the build needs
 * no network, the browser makes no third-party request, and there is no
 * render-blocking stylesheet from someone else's domain. Both are variable
 * files cut to the latin subset, 41 KB and 30 KB, and both are preloaded because
 * both are painted above the fold.
 *
 * Arabic is drawn with the same two faces and falls back to the system's Arabic
 * font: neither file carries an Arabic subset, and inventing one would mean a
 * third download for every reader of a page that already has two. The stack in
 * globals.css names the Arabic system faces first for `lang="ar"`.
 */
const bricolage = localFont({
  src: "../fonts/bricolage.woff2",
  variable: "--font-bricolage",
  weight: "400 800",
  style: "normal",
  display: "swap",
  preload: true,
  adjustFontFallback: "Arial",
  fallback: ["Arial", "ui-sans-serif", "system-ui", "sans-serif"],
});

const instrument = localFont({
  src: "../fonts/instrument.woff2",
  variable: "--font-instrument",
  weight: "400 700",
  style: "normal",
  display: "swap",
  preload: true,
  adjustFontFallback: "Arial",
  fallback: ["Arial", "ui-sans-serif", "system-ui", "sans-serif"],
});

/**
 * The document both languages share.
 *
 * Only three things differ between the two trees: the `lang` and `dir` of the
 * document, the language the client components read their strings from, and the
 * category names in the header. Everything else - the fonts, the session-free
 * chrome, the footer, the JSON-LD - is the same store.
 */
export async function SiteShell({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  // Deliberately session-free. Reading the session here would make every page on
  // the site dynamic and uncacheable, including the product pages that are the
  // whole point of the edge cache. The header asks /api/session for the cart
  // count and the account state from the browser instead (see SiteChrome).
  const navCategories = await listNavCategories();

  return (
    <html
      lang={htmlLang(locale)}
      dir={direction(locale)}
      className={`${bricolage.variable} ${instrument.variable}`}
    >
      <body className="flex min-h-screen flex-col antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd([organizationJsonLd(), websiteJsonLd()]),
          }}
        />
        <Suspense fallback={null}>
          <TopProgressBar />
        </Suspense>
        <LocaleProvider locale={locale}>
          <SiteChrome
            categories={
              navCategories?.map((category) => ({
                name: categoryName(locale, category),
                slug: category.slug,
              })) ?? []
            }
          />
          <div>{children}</div>
          <SiteFooter locale={locale} />
        </LocaleProvider>
      </body>
    </html>
  );
}
