import type { Metadata } from "next";
import { CatalogPage } from "@/app/_catalog/catalog-page";

/**
 * The catalogue, as a buyer first meets it: page one, no filters.
 *
 * This route reads nothing from the request, so Next prerenders it and the CDN
 * serves it like a product page. That is the whole point of the split: the page
 * every visitor starts on used to be rendered per request because it read the
 * query string, which meant the first visitor after a quiet spell waited for a
 * cold render of a page that is identical for everybody.
 *
 * A listing URL that does carry a query (`?q=`, `?sort=`, `?page=`, a filter) is
 * rewritten by middleware to `/lister`, which renders the same component with
 * those filters. The address in the browser does not change.
 */
export const revalidate = 300;

export const metadata: Metadata = {
  title: "Tous les produits",
  description:
    "Tout le catalogue Sallatix à prix en dirhams : santé, maison, téléphonie et sport. Livraison partout au Maroc, paiement à la livraison.",
  alternates: {
    canonical: "/products",
    languages: {
      "fr-MA": "/products",
      "ar-MA": "/ar/products",
      "x-default": "/products",
    },
  },
  openGraph: {
    type: "website",
    siteName: "Sallatix",
    title: "Tous les produits · Sallatix",
    description:
      "Tout le catalogue Sallatix à prix en dirhams. Livraison partout au Maroc, paiement à la livraison.",
    url: "/products",
  },
};

export default function CatalogIndexPage() {
  return <CatalogPage locale="fr" searchParams={Promise.resolve({})} />;
}
