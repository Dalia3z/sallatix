import type { NextConfig } from "next";

/**
 * Content Security Policy, in Report-Only first.
 *
 * Report-Only blocks nothing: the browser reports what an enforced policy would
 * have refused, so the site cannot break while the policy is being proven. The
 * next step is to read those reports on the real pages and then send the same
 * value under `Content-Security-Policy`.
 *
 * `unsafe-inline` on scripts is what Next needs for its inline bootstrap and
 * flight payload; removing it means nonces through middleware, which is a
 * separate change. Styles are inline by nature here (Tailwind plus inline
 * style attributes), so style-src keeps it too.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  // googletagmanager.com serves gtag.js, the Google Analytics loader. Without
  // it here the enforced policy on the storefront would refuse the tag and the
  // shop would collect nothing while looking like it was collecting.
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.r2.dev https://picsum.photos https://www.google-analytics.com https://www.googletagmanager.com",
  "font-src 'self' data:",
  "connect-src 'self' https://*.r2.dev https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  // Nothing on this site opens a window onto another origin, so isolating the
  // browsing context costs nothing and takes away the handle a cross-window
  // attack needs.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

/**
 * Files in `public/` are served by Vercel with `max-age=0, must-revalidate`, so
 * every visit re-validates the logo and the icons before it can paint them.
 * Product photos carry a content hash in their name and never change in place,
 * so they can be cached hard; the logo and icons keep a day and then revalidate
 * in the background, which lets a rebrand still land.
 */
const assetCacheHeaders = [
  { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
];
const brandAssetCacheHeaders = [
  {
    key: "Cache-Control",
    value: "public, max-age=86400, stale-while-revalidate=2592000",
  },
];

/**
 * Image hosts allowed by `next/image`. Cloudflare R2 default public host is
 * `pub-<hash>.r2.dev`; a custom domain configured via R2_PUBLIC_BASE_URL is
 * added when present.
 */
function r2RemotePatterns(): Array<{ protocol: "https"; hostname: string }> {
  const patterns: Array<{ protocol: "https"; hostname: string }> = [
    { protocol: "https", hostname: "**.r2.dev" },
  ];
  const base = process.env.R2_PUBLIC_BASE_URL;
  if (base) {
    try {
      const hostname = new URL(base).hostname;
      if (hostname && !hostname.endsWith(".r2.dev")) {
        patterns.push({ protocol: "https", hostname });
      }
    } catch {
      // Ignore a malformed base URL; the wildcard above still applies.
    }
  }
  return patterns;
}

/** Buyer pages, where the policy is enforced because it was proven on them. */
const STOREFRONT_ROUTES = [
  "/",
  "/ar",
  "/ar/:path*",
  "/products",
  "/products/:path*",
  "/categories",
  "/categories/:path*",
  "/cart",
  "/checkout",
  "/checkout/:path*",
  "/delivery",
  "/delivery-and-returns",
  "/returns",
  "/terms",
  "/privacy",
  "/contact",
];

/** Pages behind a session, which keep Report-Only until they can be tested. */
const SESSION_ROUTES = [
  "/login",
  "/register",
  "/verify-email",
  "/account/:path*",
  "/admin/:path*",
  "/dashboard/:path*",
  "/livreur/:path*",
  "/order/:path*",
  "/api/:path*",
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    /**
     * How long the browser's router cache may reuse a page it has already
     * visited, in seconds.
     *
     * The default for a dynamic segment is zero, so tapping back to a listing,
     * or returning to a product already seen, re-asked the server and the buyer
     * waited through the same round trip again on a weak connection. Thirty
     * seconds for dynamic pages and five minutes for the prerendered ones is
     * the same freshness the pages already had server-side (the catalogue
     * revalidates every 300s), and it makes a repeat tap instant.
     */
    staleTimes: { dynamic: 30, static: 300 },
  },
  /**
   * Prisma ships a WASM query engine per database dialect: cockroachdb, mysql,
   * postgresql, sqlite and sqlserver, in two families, ten files and 26.7MB in
   * all. This app only ever opens a Postgres connection, so the other eight are
   * dead weight in every deployment's traced server bundle. They are excluded
   * from tracing here; the two postgresql engines stay.
   */
  /**
   * The studio photo set is committed under `catalog/studio/` and read from
   * disk by the one-off maintenance route that uploads it to R2. Next traces
   * files a route imports, not files it opens by path, so the folder is named
   * here or the route would find an empty directory on the deployment.
   */
  outputFileTracingIncludes: {
    "/api/maintenance/studio-images": ["./catalog/studio/**"],
  },
  outputFileTracingExcludes: {
    "*": [
      "node_modules/@prisma/client/runtime/*cockroachdb*",
      "node_modules/@prisma/client/runtime/*mysql*",
      "node_modules/@prisma/client/runtime/*sqlite*",
      "node_modules/@prisma/client/runtime/*sqlserver*",
    ],
  },
  images: {
    // One quality for the whole shop. A transformation is billed per
    // (source, width, quality, format) combination, so every quality in this
    // list is a second copy of every photo. 75 is the default Next asks for
    // and it is what the cards, the gallery and the shelves all request now:
    // the gallery used to ask for 90, which doubled its variants for a
    // difference nobody could see at the 600px the photo is shown at.
    qualities: [75],
    // Vercel's Hobby plan includes 5,000 image transformations a rolling 30
    // days, and the catalogue is 571 products and 1,092 photos: the widths a
    // page lists in its srcset are not free, because a real mix of phones,
    // tablets and desktops ends up asking for most of them. The defaults offer
    // sixteen; seven were listed here. These three are the ones the layout
    // actually needs: 384 for a card on a phone (45vw of a 390px screen at 2x),
    // 640 for a card on a phone at 3x and on a tablet, 1080 for the product
    // gallery and the wide crop on the product page. The hero used to pull a
    // 1920; it is a file in `public/hero` now, so 1920 is gone.
    deviceSizes: [640, 1080],
    imageSizes: [384],
    // A transformed variant stays valid as long as its source does, and a new
    // upload always gets a new key in R2, so a year is safe and stops the
    // optimizer re-doing the same work every few hours.
    minimumCacheTTL: 31536000,
    // WebP only. AVIF is smaller per file, but it is a second cache entry for
    // every photo, and the transformation budget is the thing that ran out: at
    // three widths the whole catalogue is 3,276 variants in WebP against 6,552
    // in both formats. A card is 21KB as WebP and the gallery photo 62KB, and
    // the one image where the last byte matters - the hero - is served as AVIF
    // from `public/hero`, outside the optimizer entirely.
    formats: ["image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "picsum.photos" },
      ...r2RemotePatterns(),
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      // The storefront is where the policy has been proven on real pages, so it
      // is enforced there. Everything behind a session - admin, dashboard,
      // livreur, account, login, order lookup - keeps Report-Only until it can
      // be exercised with a session: a broken admin screen costs more than an
      // unenforced header on a page we cannot test.
      ...STOREFRONT_ROUTES.map((source) => ({
        source,
        headers: [{ key: "Content-Security-Policy", value: contentSecurityPolicy }],
      })),
      ...SESSION_ROUTES.map((source) => ({
        source,
        headers: [
          { key: "Content-Security-Policy-Report-Only", value: contentSecurityPolicy },
        ],
      })),
      /**
       * The two home pages, in the browser cache.
       *
       * They are prerendered and the CDN already holds them, but Next marks them
       * `max-age=0, must-revalidate`, so a returning visitor still spent a round
       * trip revalidating a page they already had. A minute of browser cache,
       * refreshed in the background, costs nothing and removes that wait.
       */
      ...["/", "/ar"].map((source) => ({
        source,
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=60, stale-while-revalidate=600",
          },
        ],
      })),
      /**
       * Catalogue HTML, cached in the browser for a minute and refreshed in the
       * background after that.
       *
       * Next marks an ISR page `max-age=0, must-revalidate`, so every visit, and
       * every prefetched language switch, still spent a round trip
       * revalidating a document the browser already had. On a weak connection
       * that round trip is the whole wait. The pages are rebuilt at the edge
       * every 300s, so a minute of browser cache changes nothing a buyer can
       * see, and the prefetched page is then painted from the cache with no
       * network at all.
       *
       * `:slug([^.]*)` keeps the rule on the pages: a dot means a file, and the
       * photos below keep their own immutable cache.
       */
      ...[
        "/products",
        "/ar/products",
        "/products/page/:path*",
        "/ar/products/page/:path*",
        "/products/:slug([^.]*)",
        "/ar/products/:slug([^.]*)",
        "/categories/:slug([^.]*)",
        "/ar/categories/:slug([^.]*)",
      ].map((source) => ({
        source,
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=60, stale-while-revalidate=600",
          },
        ],
      })),
      {
        // Product photos in public/products, and only those. `/products/:path*`
        // also matched the product pages themselves, which was harmless while
        // they were rendered per request and became a year-long immutable cache
        // on the HTML the moment they were prerendered: a returning visitor
        // would never have seen a price change. Slugs never contain a dot, so
        // requiring one keeps the rule on the files.
        source: "/products/:file(.*\\..*)",
        headers: assetCacheHeaders,
      },
      {
        source: "/icons/:path*",
        headers: brandAssetCacheHeaders,
      },
      {
        source: "/sallatix-logo.png",
        headers: brandAssetCacheHeaders,
      },
    ];
  },
};

export default nextConfig;
