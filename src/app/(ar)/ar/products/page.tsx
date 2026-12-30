import type { Metadata } from "next";
import { CatalogPage } from "@/app/_catalog/catalog-page";

export const revalidate = 300;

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
  },
};

export default function ArabicCatalog() {
  // No searchParams: the bare Arabic catalogue is prerendered. Anything with a
  // query string is rewritten to /ar/lister by middleware.
  return <CatalogPage locale="ar" searchParams={Promise.resolve({})} />;
}
