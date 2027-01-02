import type { Metadata } from "next";
import {
  CatalogView,
  NO_FILTERS,
  frenchCatalogMetadata,
  parseCatalogPageNumber,
} from "@/app/(fr)/products/(list)/page";

/**
 * Page two and beyond of the catalogue.
 *
 * The page number is a path segment rather than a query string, which is what
 * keeps `/products` itself static: it reads nothing from the request and is
 * served from the edge, while this route is rendered on demand and cached the
 * same way. Old `?page=2` links are redirected here by the middleware.
 */
export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ page: string }>;
}): Promise<Metadata> {
  const { page } = await params;
  return frenchCatalogMetadata(parseCatalogPageNumber(page), NO_FILTERS);
}

export default async function FrenchCatalogPageRoute({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const { page } = await params;
  const number = parseCatalogPageNumber(page);
  return <CatalogView locale="fr" page={number} filters={NO_FILTERS} />;
}
