import type { Metadata } from "next";
import CatalogPage from "@/app/(fr)/products/(list)/page";
import { siteSocial } from "@/lib/seo/social";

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
    images: siteSocial().images,
  },
  twitter: siteSocial().twitter,
};

export default function ArabicCatalog(props: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return <CatalogPage locale="ar" searchParams={props.searchParams} />;
}
