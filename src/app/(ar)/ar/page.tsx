import type { Metadata } from "next";
import Home from "@/app/(fr)/page";
import { siteSocial } from "@/lib/seo/social";

// Same caching as the French home: built once, rebuilt in the background.
export const revalidate = 300;

export const metadata: Metadata = {
  title: "متجر إلكتروني في المغرب، الدفع عند التسليم",
  description:
    "متجر Sallatix: صحة، منزل، هواتف ورياضة بأسعار بالدرهم. التوصيل إلى جميع أنحاء المغرب، والدفع عند التسليم.",
  alternates: {
    canonical: "/ar",
    languages: { "fr-MA": "/", "ar-MA": "/ar", "x-default": "/" },
  },
  openGraph: {
    type: "website",
    siteName: "Sallatix",
    locale: "ar_MA",
    title: "Sallatix – متجر إلكتروني في المغرب، الدفع عند التسليم",
    description:
      "صحة، منزل، هواتف ورياضة بأسعار بالدرهم. التوصيل إلى جميع أنحاء المغرب، والدفع عند التسليم.",
    url: "/ar",
    images: siteSocial().images,
  },
  twitter: siteSocial().twitter,
};

export default function ArabicHome() {
  return <Home locale="ar" />;
}
