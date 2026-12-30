import type { Metadata } from "next";
import { CatalogPage, generateMetadata as catalogMetadata } from "@/app/_catalog/catalog-page";

/**
 * The filtered catalogue.
 *
 * Not a page anyone is sent to: middleware rewrites `/products?q=…`, `?sort=…`,
 * `?page=…` and the filter parameters here, so the address bar keeps the URL the
 * buyer followed while this route renders the results. It reads the query
 * string, which makes it dynamic, which is exactly why it is a separate route
 * from the bare catalogue.
 */
export const dynamic = "force-dynamic";

/** Never indexed: the canonical catalogue is /products. */
export async function generateMetadata(props: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}): Promise<Metadata> {
  const base = await catalogMetadata(props);
  return { ...base, robots: { index: false, follow: true } };
}

export default function FilteredCatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return <CatalogPage locale="fr" searchParams={searchParams} />;
}
