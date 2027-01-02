import type { Metadata } from "next";
import { CatalogView, NO_FILTERS } from "@/app/(fr)/products/(list)/page";
import { siteSocial } from "@/lib/seo/social";

/**
 * Page one of the Arabic catalogue, the twin of the French one: no props, no
 * request data, rendered at build time and served from the edge.
 */
export const revalidate = 60;

export const metadata: Metadata = {
  title: "كل المنتجات",
  description:
    "كل منتجات Sallatix بأسعار بالدرهم: صحة، منزل، هواتف ورياضة. التوصيل إلى جميع أنحاء المغرب، والدفع عند التسليم.",
  alternates: {
    canonical: "/ar/products",
    languages: {
      "fr-MA": "/products",
      "ar-MA": "/ar/products",
      "x-default": "/products",
    },
  },
  openGraph: {
    type: "website",
    siteName: "Sallatix",
    locale: "ar_MA",
    title: "كل المنتجات · Sallatix",
    description:
      "كل منتجات Sallatix بأسعار بالدرهم. التوصيل إلى جميع أنحاء المغرب، والدفع عند التسليم.",
    url: "/ar/products",
    images: siteSocial().images,
  },
  twitter: siteSocial().twitter,
};

export default function ArabicCatalog() {
  return <CatalogView locale="ar" page={1} filters={NO_FILTERS} />;
}
