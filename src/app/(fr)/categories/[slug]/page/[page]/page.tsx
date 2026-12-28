import type { Metadata } from "next";
import {
  CategoryView,
  categoryMetadata,
  parsePageNumber,
} from "@/app/(fr)/categories/[slug]/page";

/**
 * Page two and beyond of a category.
 *
 * The page number is a path segment rather than a query string, which is what
 * keeps the category itself static: `/categories/maison` reads nothing from the
 * request and is served from the cache, while this route is the only one that
 * varies. Old `?page=2` links are redirected here by the middleware.
 */
export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; page: string }>;
}): Promise<Metadata> {
  const { slug, page } = await params;
  return categoryMetadata(slug, parsePageNumber(page));
}

export default async function CategoryPageRoute({
  params,
}: {
  params: Promise<{ slug: string; page: string }>;
}) {
  const { slug, page } = await params;
  return <CategoryView slug={slug} page={parsePageNumber(page)} />;
}
