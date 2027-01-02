import type { Metadata } from "next";
import {
  CatalogView,
  frenchCatalogMetadata,
  parseCatalogFilters,
} from "@/app/(fr)/products/(list)/page";

/**
 * The filtered catalogue: the only listing view rendered per request.
 *
 * Its content really does depend on the request, so it cannot be cached, and
 * that is fine: it is not the page an ad lands on. `/products?…` is rewritten
 * here by the middleware, so every filtered URL keeps the address it always
 * had and this route is never the one a buyer types.
 *
 * Nothing here reads the session, so the page is identical for every visitor
 * with the same filters; it is the query string, not the visitor, that decides
 * what it shows.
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
  return frenchCatalogMetadata(parsePage(sp.page), parseCatalogFilters(sp));
}

export default async function FilteredCatalogRoute({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  return (
    <CatalogView
      locale="fr"
      page={parsePage(sp.page)}
      filters={parseCatalogFilters(sp)}
    />
  );
}
