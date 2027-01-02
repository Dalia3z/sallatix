import type { Metadata } from "next";
import {
  CatalogView,
  NO_FILTERS,
  arabicCatalogMetadata,
  parseCatalogPageNumber,
} from "@/app/(fr)/products/(list)/page";

/** Page two and beyond of the Arabic catalogue, a path segment like the French. */
export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ page: string }>;
}): Promise<Metadata> {
  const { page } = await params;
  return arabicCatalogMetadata(parseCatalogPageNumber(page), NO_FILTERS);
}

export default async function ArabicCatalogPageRoute({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const { page } = await params;
  const number = parseCatalogPageNumber(page);
  return <CatalogView locale="ar" page={number} filters={NO_FILTERS} />;
}
