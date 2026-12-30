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
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.r2.dev https://picsum.photos",
  "font-src 'self' data:",
  "connect-src 'self' https://*.r2.dev",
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
    // Hero photos are photographic backgrounds behind a scrim; 60 is
    // indistinguishable from 75 at those sizes and about a third lighter.
    // Next only serves a quality that is listed here. 90 was listed and never
    // requested, and every quality multiplies the transformation count.
    // 90 is the gallery: the product photo is the thing a buyer zooms into, and
    // at full screen the difference between 75 and 90 is visible on a matte
    // black box and on brushed metal. Cards and heroes stay at 60/75.
    qualities: [60, 75, 90],
    // Vercel's Hobby plan includes 5,000 image transformations a month, and
    // every distinct (source, width, quality, format) is one of them. The
    // defaults offer sixteen widths; the layout uses six. These are the widths
    // the markup actually asks for: the hero at 640 on a phone and 1920 on a
    // desktop, product cards at 64, 128, 256 and 384.
    deviceSizes: [640, 1080, 1920],
    imageSizes: [64, 128, 256, 384],
    // A transformed variant stays valid as long as its source does, and a new
    // upload always gets a new key in R2, so a year is safe and stops the
    // optimizer re-doing the same work every few hours.
    minimumCacheTTL: 31536000,
    // AVIF first, WebP as the fallback. The browser's Accept header decides,
    // so a client that cannot read AVIF still gets the WebP it got before. A
    // photographic hero is where AVIF earns its keep: roughly half the bytes of
    // the same WebP at the same visual quality, which is the LCP byte cost of
    // the uncropped phone hero.
    formats: ["image/avif", "image/webp"],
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
       * The catalogue listing and the two home pages, at the edge.
       *
       * /products reads its filters from the query string, and that is what
       * makes Next render it per request and mark it `private, no-store`: no
       * edge cache at all, so the first visitor after a quiet spell paid the
       * whole render for a page that is identical for everybody (2.9s
       * measured). Nothing in that HTML is per-user: the cart count and the
       * account link come from /api/session in the browser, which is why the
       * shell could be made session-free in the first place.
       *
       * A minute at the edge, refreshed behind the visitor for an hour after
       * that, so an idle catalogue is served from cache while it rebuilds
       * rather than making the next visitor wait for the rebuild.
       */
      ...["/products", "/ar/products"].map((source) => ({
        source,
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=30, s-maxage=60, stale-while-revalidate=3600",
          },
        ],
      })),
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
