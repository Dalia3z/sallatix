import type { Metadata } from "next";
import { GiftCollectionView } from "@/app/(fr)/cadeaux-de-fin-d-annee/page";
import { GIFT_COLLECTION } from "@/lib/catalog/gift-collection";
import { siteSocial } from "@/lib/seo/social";

/**
 * The gift collection, in Arabic: same products, same prices, its own copy.
 */
export const revalidate = 300;

const PATH = `/${GIFT_COLLECTION.slug}`;

export const metadata: Metadata = {
  title: GIFT_COLLECTION.ar.name,
  description: GIFT_COLLECTION.ar.description,
  alternates: {
    canonical: `/ar${PATH}`,
    languages: {
      "fr-MA": PATH,
      "ar-MA": `/ar${PATH}`,
      "x-default": PATH,
    },
  },
  openGraph: {
    type: "website",
    siteName: "Sallatix",
    locale: "ar_MA",
    title: GIFT_COLLECTION.ar.name,
    description: GIFT_COLLECTION.ar.description,
    url: `/ar${PATH}`,
    images: siteSocial().images,
  },
  twitter: siteSocial().twitter,
  robots: { index: true, follow: true },
};

export default function ArabicGiftCollectionPage() {
  return <GiftCollectionView locale="ar" />;
}
