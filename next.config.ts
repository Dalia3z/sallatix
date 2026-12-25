import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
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

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    // Hero photos are photographic backgrounds behind a scrim; 60 is
    // indistinguishable from 75 at those sizes and about a third lighter.
    // Next only serves a quality that is listed here.
    qualities: [60, 75, 90],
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
      {
        source: "/products/:path*",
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
