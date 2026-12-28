import type { Metadata } from "next";
import { pageAlternates } from "@/lib/seo/alternates";
import { Link } from "@/components/locale-link";
import { IconArrowRight, categoryGlyph } from "@/components/icons";
import { listActiveCategoriesWithCounts } from "@/lib/catalog/queries";
import { categoryName } from "@/lib/i18n/catalog-ar";
import { getT, type Locale } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Toutes les catégories",
  description:
    "Tous les rayons Sallatix : maison, santé, téléphonie, sport et plus, à prix en dirhams. Livraison partout au Maroc, paiement à la livraison.",
  alternates: pageAlternates("/categories"),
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
export default async function CategoriesPage({ locale = "fr" }: { locale?: Locale } = {}) {
  const t = getT(locale);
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
    <main className="mx-auto max-w-[1320px] px-4 py-8 md:px-6 md:py-12 lg:px-10">
      <nav className="text-meta text-sand-600">
        <Link href="/" className="transition-colors duration-150 hover:text-ink">
          {t.nav.home}
        </Link>
        {" / "}
        <span className="text-ink">{t.nav.categories}</span>
      </nav>

      <h1 className="mt-5 font-display text-title font-semibold tracking-tight text-ink">
        {t.categories.title}
      </h1>
      <p className="mt-2 max-w-[62ch] text-body text-sand-700">
        {t.categories.subtitle(categories.length)}{" "}
        <Link href="/products" className="font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-600">
          {t.categories.allProducts}
        </Link>
        .
      </p>

      {!result.ok ? (
        <div className="mt-8 rounded-md border border-dashed border-sand-300 px-6 py-10 text-center text-body text-sand-600">
          {t.categories.unavailable}
        </div>
      ) : categories.length === 0 ? (
        <div className="mt-8 rounded-md border border-sand-200 bg-surface px-6 py-10 text-center text-body text-sand-600">
          {t.categories.empty}
        </div>
      ) : (
        <ul className="mt-8 grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3">
          {categories.map((category) => {
            const Glyph = categoryGlyph(category.name);
            return (
              <li key={category.id}>
                <Link
                  href={`/categories/${category.slug}`}
                  className="group flex items-center gap-3.5 rounded-md border border-sand-200 bg-surface px-4 py-3.5 transition-[border-color,background-color] duration-150 hover:border-brand-300 hover:bg-brand-50"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-brand-50 text-brand-700 transition-colors duration-150 group-hover:bg-surface">
                    <Glyph className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-body font-medium leading-snug text-ink">
                      {categoryName(locale, category)}
                    </span>
                    <span className="mt-0.5 block text-meta text-sand-600">
                      {t.categories.productsCount(category.productCount)}
                    </span>
                  </span>
                  <IconArrowRight className="h-4 w-4 shrink-0 text-sand-400 transition-[transform,color] duration-200 ease-out-quad group-hover:translate-x-0.5 group-hover:text-brand-700" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
