import type { Metadata } from "next";
import { CatalogPage } from "@/app/_catalog/catalog-page";

/**
 * The filtered catalogue, in Arabic. See the French route for why the split
 * exists: `/ar/products` is prerendered, and any query string on it is
 * rewritten here.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "المنتجات",
  robots: { index: false, follow: true },
  alternates: { canonical: "/ar/products" },
};

export default function FilteredArabicCatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return <CatalogPage locale="ar" searchParams={searchParams} />;
}
