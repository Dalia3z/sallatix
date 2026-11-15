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
    ];
  },
};

export default nextConfig;
