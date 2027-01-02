import type { Metadata } from "next";
import {
  CatalogView,
  arabicCatalogMetadata,
  parseCatalogFilters,
} from "@/app/(fr)/products/(list)/page";

/**
 * The filtered Arabic catalogue. `/ar/products?…` is rewritten here by the
 * middleware, so the Arabic listing keeps the same split as the French one.
 */
export const dynamic = "force-dynamic";

function parsePage(raw: string | string[] | undefined): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const parsed = Number((value ?? "").trim() || "1");
  return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 1;
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}): Promise<Metadata> {
  const sp = await searchParams;
  return arabicCatalogMetadata(parsePage(sp.page), parseCatalogFilters(sp));
}

export default async function ArabicFilteredCatalogRoute({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  return (
    <CatalogView
      locale="ar"
      page={parsePage(sp.page)}
      filters={parseCatalogFilters(sp)}
    />
  );
}
