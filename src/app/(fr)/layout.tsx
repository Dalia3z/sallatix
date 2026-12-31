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
