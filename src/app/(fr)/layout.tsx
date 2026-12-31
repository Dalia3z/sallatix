import type { Metadata, Viewport } from "next";
import { SiteShell } from "@/app/_shell/site-shell";
import { appBaseUrl } from "@/lib/site-url";
import { siteSocial } from "@/lib/seo/social";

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
  // Bing Webmaster Tools, proven by a meta tag rather than a DNS record: the
  // zone's A and CNAME entries point the shop at Vercel and must not be touched
  // for a verification. Bing asks for the tag to stay in place to keep the site
  // verified.
  verification: { other: { "msvalidate.01": "7B71080EC26E44837D82985D96F147EA" } },
  openGraph: {
    type: "website",
    siteName: "Sallatix",
    locale: "fr_MA",
    title: "Sallatix – Boutique en ligne au Maroc, paiement à la livraison",
    description:
      "Santé, maison, téléphonie et sport à prix en dirhams. Livraison partout au Maroc, paiement à la livraison.",
    images: siteSocial().images,
  },
  twitter: siteSocial().twitter,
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

export default function FrenchLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <SiteShell locale="fr">{children}</SiteShell>;
}
