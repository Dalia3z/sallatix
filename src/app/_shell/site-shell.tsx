import localFont from "next/font/local";
import { Suspense } from "react";
import { LocaleProvider } from "@/components/locale-provider";
import { SiteFooter } from "@/components/site-footer";
import { WhatsAppFloat } from "@/components/whatsapp-float";
import { SiteChrome } from "@/components/site-chrome";
import { GoogleAnalytics } from "@/components/google-analytics";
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

/**
 * Arabic, self-hosted for the same reason as the Latin faces: no third-party
 * request at runtime and no build that depends on someone else's CDN.
 *
 * IBM Plex Sans Arabic: a humanist Arabic with real 400/500/600/700 weights,
 * drawn to sit beside a Latin grotesque rather than compete with it. Its
 * letterforms stay open at 13px, which is where Arabic usually fills in and
 * turns into a grey band, and the headline weight reads as a headline without
 * the calligraphic heaviness that made the inherited Latin fallback look wrong.
 *
 * Two families are declared, not one: the Arabic subset carries no Latin glyphs,
 * so prices, model numbers and brand names ("MAD", "Kemei KM-034") are drawn by
 * the Latin subset of the same family, then by Instrument Sans.
 */
const arabic = localFont({
  src: [
    { path: "../fonts/ibm-plex-arabic-400-arabic.woff2", weight: "400", style: "normal" },
    { path: "../fonts/ibm-plex-arabic-500-arabic.woff2", weight: "500", style: "normal" },
    { path: "../fonts/ibm-plex-arabic-600-arabic.woff2", weight: "600", style: "normal" },
    { path: "../fonts/ibm-plex-arabic-700-arabic.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-arabic",
  display: "swap",
  // Only the Arabic tree uses it; preloading it in the French tree would spend
  // bytes on a font those pages never reference.
  preload: false,
  adjustFontFallback: false,
  // No fallback list here: next/font would fold it into the CSS variable, and
  // the Arabic family has to stay the first name in the chain.
  fallback: [],
});

const arabicLatin = localFont({
  src: [
    { path: "../fonts/ibm-plex-arabic-400-latin.woff2", weight: "400", style: "normal" },
    { path: "../fonts/ibm-plex-arabic-500-latin.woff2", weight: "500", style: "normal" },
    { path: "../fonts/ibm-plex-arabic-600-latin.woff2", weight: "600", style: "normal" },
    { path: "../fonts/ibm-plex-arabic-700-latin.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-arabic-latin",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  fallback: [],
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
      className={
        locale === "ar"
          ? `${arabic.variable} ${arabicLatin.variable} ${bricolage.variable} ${instrument.variable}`
          : `${bricolage.variable} ${instrument.variable}`
      }
    >
      <body className="flex min-h-screen flex-col antialiased">
        {/* When the image optimizer's monthly allowance is gone, Vercel answers
            a variant it has not cached with a 402 instead of a picture, and the
            browser paints the alt text: on a shop that is a product with no
            photo. The allowance is a rolling 30 days, so it can come back in
            the middle of a busy week even with the widths and formats in
            next.config.ts cut to the bone.

            This listener is the whole safety net: when an optimizer URL fails,
            it puts the original file back in the same <img>. The photo a buyer
            sees is then the full-size original from R2 rather than nothing -
            heavier than a variant, which is the right trade for a shop. It is
            capture-phase because image errors do not bubble, and it runs before
            any image in the page can load because it is the first thing in the
            body. One listener for the whole site, no component changed. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){document.addEventListener("error",function(e){var t=e.target;if(!t||t.tagName!=="IMG"||t.dataset.rawFallback)return;var s=t.currentSrc||t.src||"";var m=/[?&]url=([^&]+)/.exec(s);if(!m)return;t.dataset.rawFallback="1";try{var u=decodeURIComponent(m[1]);t.removeAttribute("srcset");t.removeAttribute("sizes");t.src=u;}catch(_){}},true);})();`,
          }}
        />
        {/* Without JavaScript, a streamed route stays exactly as the server sent
            it: the real page inside a hidden boundary, the loader on screen
            forever. These two rules are the whole fallback - they cost nothing
            when scripting is on, because a browser with it never applies them. */}
        <noscript>
          <style>{`@layer base{div[id^="S:"][hidden],div[hidden]:has(> [id^="S:"]){display:block!important}[data-page-loader]{display:none!important}}`}</style>
        </noscript>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd([organizationJsonLd(), websiteJsonLd()]),
          }}
        />
        <LocaleProvider locale={locale}>
          {/* Inside the provider on purpose: the bar says "Chargement…" in the
              language of the page it is loading. */}
          <Suspense fallback={null}>
            <TopProgressBar />
          </Suspense>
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
          <WhatsAppFloat />
          {/* One tag for both languages: the French and Arabic trees share this
              document, so a page is measured whichever door the visitor used.
              It loads after the page is interactive and never blocks the paint. */}
          <GoogleAnalytics />
        </LocaleProvider>
      </body>
    </html>
  );
}
