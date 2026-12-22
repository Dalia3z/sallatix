import type { Metadata } from "next";
import Link from "next/link";
import { listActiveCategoriesWithCounts } from "@/lib/catalog/queries";

export const metadata: Metadata = {
  title: "All categories",
  description: "Every category in the Sallatix catalogue.",
};

export const dynamic = "force-dynamic";

/**
 * The full category index.
 *
 * The homepage shows a short selection; this page is where every category
 * lives, so a buyer can still reach one that did not earn a tile. Tiles are
 * sized to stay legible on a phone: one emoji-or-initial per tile, the name on
 * two lines, and the number of products behind it.
 */
export default async function CategoriesPage() {
  const result = await listActiveCategoriesWithCounts();
  const all = result.ok ? result.data : [];

  // Two rows with the same name are one category to a buyer.
  const seen = new Set<string>();
  const categories = all.filter((category) => {
    const key = category.name.trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <nav className="text-sm text-brand-900/60">
        <Link href="/" className="hover:text-brand-900">
          Home
        </Link>
        {" / "}
        <span className="text-brand-900">Categories</span>
      </nav>

      <h1 className="mt-4 text-2xl font-bold tracking-tight text-brand-950">
        All categories
      </h1>
      <p className="mt-1 text-sm text-brand-900/70">
        {categories.length} categor{categories.length === 1 ? "y" : "ies"}. Browse
        everything in{" "}
        <Link href="/products" className="font-medium text-brand-600 hover:text-brand-700">
          all products
        </Link>
        .
      </p>

      {!result.ok ? (
        <div className="mt-8 rounded-xl border border-brand-100 bg-surface p-6 text-center text-sm text-brand-900/70">
          Could not load categories. Please try again later.
        </div>
      ) : categories.length === 0 ? (
        <div className="mt-8 rounded-xl border border-brand-100 bg-surface p-6 text-center text-sm text-brand-900/70">
          No categories yet.
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {categories.map((category) => {
            const initial = category.name.trim().charAt(0).toUpperCase();
            return (
              <Link
                key={category.id}
                href={`/products?category=${category.slug}`}
                className="group flex items-center gap-3 rounded-xl border border-brand-100 bg-surface p-3 shadow-card transition-all hover:border-brand-300 hover:shadow-lift"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-base font-bold text-brand-600">
                  {initial}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium leading-tight text-brand-950">
                    {category.name}
                  </span>
                  <span className="mt-0.5 block text-xs text-brand-900/60">
                    {category.productCount} product
                    {category.productCount === 1 ? "" : "s"}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
