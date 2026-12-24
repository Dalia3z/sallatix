import type { MetadataRoute } from "next";
import { listActiveCategories, listPublicProducts } from "@/lib/catalog/queries";
import { appBaseUrl } from "@/lib/site-url";

/**
 * Everything a buyer is meant to find, and nothing else.
 *
 * Regenerated hourly rather than frozen at build time: a product that goes live
 * or sells out should reach the sitemap without waiting for the next deploy. A
 * database blip must not produce a sitemap that says the store is empty, so a
 * failed query leaves out only its own section.
 */
export const revalidate = 3600;

const STATIC_PATHS: Array<{ path: string; priority: number; changeFrequency: "daily" | "weekly" | "monthly" }> = [
  { path: "/", priority: 1, changeFrequency: "daily" },
  { path: "/products", priority: 0.9, changeFrequency: "daily" },
  { path: "/categories", priority: 0.8, changeFrequency: "weekly" },
  { path: "/delivery", priority: 0.5, changeFrequency: "monthly" },
  { path: "/delivery-and-returns", priority: 0.5, changeFrequency: "monthly" },
  { path: "/returns", priority: 0.4, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.4, changeFrequency: "monthly" },
  { path: "/privacy", priority: 0.2, changeFrequency: "monthly" },
  { path: "/terms", priority: 0.2, changeFrequency: "monthly" },
];

/** The public catalogue, paged through the same query the listing page uses. */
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

  const entries: MetadataRoute.Sitemap = STATIC_PATHS.map((entry) => ({
    url: `${base}${entry.path}`,
    lastModified: now,
    changeFrequency: entry.changeFrequency,
    priority: entry.priority,
  }));

  const [categories, products] = await Promise.all([
    listActiveCategories(),
    allPublicProducts(),
  ]);

  if (categories.ok) {
    for (const category of categories.data) {
      entries.push({
        url: `${base}/categories/${category.slug}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  }

  for (const product of products) {
    entries.push({
      url: `${base}/products/${product.slug}`,
      lastModified: product.createdAt ?? now,
      changeFrequency: "weekly",
      priority: 0.6,
    });
  }

  return entries;
}
