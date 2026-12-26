import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteChrome } from "@/components/site-chrome";
import { TopProgressBar } from "@/components/top-progress-bar";
import { listActiveCategories } from "@/lib/catalog/queries";
import { htmlLang } from "@/lib/i18n";
import { organizationJsonLd, serializeJsonLd, websiteJsonLd } from "@/lib/seo/structured-data";
import { appBaseUrl } from "@/lib/site-url";
import "./globals.css";

/**
 * The two faces, served from this deployment and from nowhere else.
 *
 * They are files in `src/app/fonts`, not a call to a font CDN: the build needs
 * no network, the browser makes no third-party request, and there is no
 * render-blocking stylesheet from someone else's domain. Both are variable
 * files cut to the latin subset (the French accents live there), 41 KB and
 * 30 KB, and both are preloaded because both are painted above the fold.
 *
 * `adjustFontFallback` gives the pre-swap text Arial's metrics, so the swap
 * moves nothing: CLS stays at 0 rather than the usual jump when a web font
 * lands.
 *
 * Display: Bricolage Grotesque — a grotesque with quirks in the a, g and y.
 * Text: Instrument Sans — quiet at 15px on a phone, clear in a price.
 */
const bricolage = localFont({
  src: "./fonts/bricolage.woff2",
  variable: "--font-bricolage",
  weight: "400 800",
  style: "normal",
  display: "swap",
  preload: true,
  adjustFontFallback: "Arial",
  fallback: ["Arial", "ui-sans-serif", "system-ui", "sans-serif"],
});

const instrument = localFont({
  src: "./fonts/instrument.woff2",
  variable: "--font-instrument",
  weight: "400 700",
  style: "normal",
  display: "swap",
  preload: true,
  adjustFontFallback: "Arial",
  fallback: ["Arial", "ui-sans-serif", "system-ui", "sans-serif"],
});

export const metadata: Metadata = {
  // Absolute URLs for canonical links and link previews. Without it Next warns
  // and emits relative Open Graph URLs, which unfurlers ignore.
  metadataBase: new URL(appBaseUrl()),
  title: {
    default: "Sallatix – Boutique en ligne au Maroc, paiement à la livraison",
    template: "%s · Sallatix",
  },
  description:
    "Boutique en ligne marocaine : santé, maison, téléphonie et sport à prix en dirhams. Livraison partout au Maroc, paiement à la livraison.",
  applicationName: "Sallatix",
  openGraph: {
    type: "website",
    siteName: "Sallatix",
    locale: "fr_MA",
    title: "Sallatix – Boutique en ligne au Maroc, paiement à la livraison",
    description:
      "Santé, maison, téléphonie et sport à prix en dirhams. Livraison partout au Maroc, paiement à la livraison.",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#0b8666",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Deliberately session-free. Reading the session here would make every page on
  // the site dynamic and uncacheable, including the product pages that are the
  // whole point of the edge cache. The header asks /api/session for the cart
  // count and the account state from the browser instead (see SiteChrome).
  const categories = await listActiveCategories();

  // The header's category row is real catalogue data. Empty on a database
  // hiccup, which simply hides the row instead of showing an empty bar.
  const navCategories = (categories.ok ? categories.data : [])
    .filter((c) => c.name.trim().length > 0)
    .slice(0, 6)
    .map((c) => ({ name: c.name, slug: c.slug }));

  return (
    <html lang={htmlLang} dir="ltr" className={`${bricolage.variable} ${instrument.variable}`}>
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
        <SiteChrome categories={navCategories} />
        {/* No flex-1 here on purpose. Growing this wrapper pinned the footer to
            the bottom of the viewport, which on a short page (the category index)
            left a band of empty paper between the last row and the footer. The
            footer now follows the content, and because it sits on the same paper
            as the page, a short page simply ends instead of showing a seam. */}
        <div>{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
