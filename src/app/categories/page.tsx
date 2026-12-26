import type { Metadata } from "next";
import Link from "next/link";
import { listActiveCategoriesWithCounts } from "@/lib/catalog/queries";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Toutes les catégories",
  description: "Toutes les catégories du catalogue Sallatix.",
};

// Catalogue pages are cached at the edge and rebuilt in the background. The
// layout no longer reads the session, so this is safe: nothing on the page
// differs per visitor. Cart, checkout, account, order and admin stay dynamic.
export const revalidate = 300;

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
      <nav className="text-sm text-brand-900/75">
        <Link href="/" className="hover:text-brand-900">
          {t.nav.home}
        </Link>
        {" / "}
        <span className="text-brand-900">{t.nav.categories}</span>
      </nav>

      <h1 className="mt-4 text-2xl font-bold tracking-tight text-brand-950">
        {t.categories.title}
      </h1>
      <p className="mt-1 text-sm text-brand-900/75">
        {t.categories.subtitle(categories.length)}{" "}
        <Link href="/products" className="font-medium text-brand-600 hover:text-brand-700">
          {t.categories.allProducts}
        </Link>
        .
      </p>

      {!result.ok ? (
        <div className="mt-8 rounded-xl border border-brand-100 bg-surface p-6 text-center text-sm text-brand-900/75">
          {t.categories.unavailable}
        </div>
      ) : categories.length === 0 ? (
        <div className="mt-8 rounded-xl border border-brand-100 bg-surface p-6 text-center text-sm text-brand-900/75">
          {t.categories.empty}
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
          {categories.map((category) => {
            const initial = category.name.trim().charAt(0).toUpperCase();
            return (
              <Link
                key={category.id}
                href={`/categories/${category.slug}`}
                className="group flex min-w-0 items-center gap-3 rounded-xl border border-brand-100 bg-surface p-3 shadow-card transition-all hover:border-brand-300 hover:shadow-lift"
              >
                <span className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full bg-brand-50 text-base font-bold text-brand-600">
                  {initial}
                </span>
                <span className="min-w-0">
                  <span className="block break-words text-sm font-medium leading-tight text-brand-950">
                    {category.name}
                  </span>
                  <span className="mt-0.5 block text-xs text-brand-900/75">
                    {t.categories.productsCount(category.productCount)}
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
