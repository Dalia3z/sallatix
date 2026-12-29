import type { MetadataRoute } from "next";
import { listActiveCategories, listPublicProducts } from "@/lib/catalog/queries";
import { appBaseUrl } from "@/lib/site-url";
import { isArabicIndexable, isIndexable } from "@/lib/seo/indexability";
import { GIFT_COLLECTION } from "@/lib/catalog/gift-collection";

/**
 * Everything a buyer is meant to find, and nothing else — in both languages.
 *
 * Regenerated every five minutes rather than frozen at build time: a product that goes live
 * or sells out should reach the sitemap without waiting for the next deploy. A
 * database blip must not produce a sitemap that says the store is empty, so a
 * failed query leaves out only its own section.
 *
 * Every French URL and its Arabic twin are listed, each naming the other and the
 * French page as x-default: a search engine that finds one of the two knows the
 * other exists.
 */
export const revalidate = 300;

interface StaticPath {
  path: string;
  priority: number;
  changeFrequency: "daily" | "weekly" | "monthly";
}

const STATIC_PATHS: StaticPath[] = [
  { path: "/", priority: 1, changeFrequency: "daily" },
  { path: "/products", priority: 0.9, changeFrequency: "daily" },
  { path: "/categories", priority: 0.8, changeFrequency: "weekly" },
  { path: "/delivery", priority: 0.5, changeFrequency: "monthly" },
  { path: "/returns", priority: 0.4, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.4, changeFrequency: "monthly" },
  { path: "/privacy", priority: 0.2, changeFrequency: "monthly" },
  { path: "/terms", priority: 0.2, changeFrequency: "monthly" },
];

function arabicPath(path: string): string {
  return path === "/" ? "/ar" : `/ar${path}`;
}

/**
 * The public catalogue, paged through the same query the listing page uses.
 *
 * Products come back with their stored description so the sitemap can apply the
 * same indexability rule as the page itself: a product whose page says noindex
 * must not be listed here, or the sitemap would contradict the page.
 */
async function allPublicProducts() {
  const pageSize = 48;
  const first = await listPublicProducts(1, pageSize);
  if (!first.ok) return [];
  const items = [...first.data.items];
  for (let page = 2; page <= first.data.totalPages && page <= 40; page += 1) {
    const next = await listPublicProducts(page, pageSize);
    if (!next.ok) break;
    items.push(...next.data.items);
  }
  return items;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = appBaseUrl();
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];

  const addBoth = (
    path: string,
    lastModified: Date,
    changeFrequency: "daily" | "weekly" | "monthly",
    priority: number,
  ) => {
    const languages = {
      "fr-MA": `${base}${path}`,
      "ar-MA": `${base}${arabicPath(path)}`,
      "x-default": `${base}${path}`,
    };
    entries.push({
      url: `${base}${path}`,
      lastModified,
      changeFrequency,
      priority,
      alternates: { languages },
    });
    entries.push({
      url: `${base}${arabicPath(path)}`,
      lastModified,
      changeFrequency,
      priority: Math.max(0.1, priority - 0.1),
      alternates: { languages },
    });
  };

  for (const entry of STATIC_PATHS) {
    addBoth(entry.path, now, entry.changeFrequency, entry.priority);
  }

  const [categories, products] = await Promise.all([
    listActiveCategories(),
    allPublicProducts(),
  ]);

  // The gift collection is a curated page of its own, in both languages.
  addBoth(`/${GIFT_COLLECTION.slug}`, now, "weekly", 0.8);

  if (categories.ok) {
    for (const category of categories.data) {
      addBoth(`/categories/${category.slug}`, now, "weekly", 0.7);
    }
  }

  for (const product of products) {
    // A thin page is not listed, and the Arabic URL waits for Arabic copy: the
    // sitemap must never list a page that says noindex.
    if (!isIndexable(product.slug, product.description)) continue;
    const path = `/products/${product.slug}`;
    const lastModified = product.createdAt ?? now;
    const languages = {
      "fr-MA": `${base}${path}`,
      "ar-MA": `${base}${arabicPath(path)}`,
      "x-default": `${base}${path}`,
    };
    entries.push({
      url: `${base}${path}`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.6,
      alternates: { languages },
    });
    if (!isArabicIndexable(product.slug, product.description)) continue;
    entries.push({
      url: `${base}${arabicPath(path)}`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.5,
      alternates: { languages },
    });
  }

  return entries;
}
