import type { Metadata, Viewport } from "next";
import { SiteShell } from "@/app/_shell/site-shell";
import { appBaseUrl } from "@/lib/site-url";
import { siteSocial } from "@/lib/seo/social";

/**
 * The Arabic store.
 *
 * Its own root layout because `lang` and `dir` are attributes of the document:
 * an Arabic page that says `lang="fr"` is a page a screen reader reads with the
 * wrong voice and a search engine has to guess about. Two root layouts, one per
 * language, is the only way to get that right while keeping the French URLs
 * exactly as they are.
 */
export const metadata: Metadata = {
  metadataBase: new URL(appBaseUrl()),
  title: {
    default: "Sallatix – متجر إلكتروني في المغرب، الدفع عند التسليم",
    template: "%s · Sallatix",
  },
  description:
    "متجر إلكتروني مغربي: صحة، منزل، هواتف ورياضة بأسعار بالدرهم. التوصيل إلى جميع أنحاء المغرب، والدفع عند التسليم.",
  applicationName: "Sallatix",
  // Bing Webmaster Tools, proven by a meta tag rather than a DNS record: the
  // zone's A and CNAME entries point the shop at Vercel and must not be touched
  // for a verification. Bing asks for the tag to stay in place to keep the site
  // verified.
  verification: { other: { "msvalidate.01": "7B71080EC26E44837D82985D96F147EA" } },
  openGraph: {
    type: "website",
    siteName: "Sallatix",
    locale: "ar_MA",
    title: "Sallatix – متجر إلكتروني في المغرب، الدفع عند التسليم",
    description:
      "صحة، منزل، هواتف ورياضة بأسعار بالدرهم. التوصيل إلى جميع أنحاء المغرب، والدفع عند التسليم.",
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

export default function ArabicLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <SiteShell locale="ar">{children}</SiteShell>;
}
