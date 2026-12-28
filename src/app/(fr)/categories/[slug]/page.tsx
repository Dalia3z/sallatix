import type { Metadata } from "next";
import { Link } from "@/components/locale-link";
import { notFound } from "next/navigation";
import { ProductTile } from "@/components/product-tile";
import {
  getActiveCategoryBySlug,
  listActiveCategories,
  listPublicProducts,
} from "@/lib/catalog/queries";
import { getT, type Locale } from "@/lib/i18n";
import { categoryName } from "@/lib/i18n/catalog-ar";
import { TrackCategory } from "@/components/track-view";
import {
  breadcrumbJsonLd,
  itemListJsonLd,
  serializeJsonLd,
} from "@/lib/seo/structured-data";

/**
 * A category page that can rank.
 *
 * Until now a category existed only as `/products?category=<slug>`, which is a
 * query string on one shared page: no title of its own, no description, nothing
 * for a search engine to treat as the page about that category. This route is
 * that page — its own title, its own copy, its own canonical, the products in it
 * and links to the categories next to it.
 */
// Catalogue pages are cached at the edge and rebuilt in the background. The
// layout no longer reads the session, so this is safe: nothing on the page
// differs per visitor. Cart, checkout, account, order and admin stay dynamic.
export const revalidate = 300;

const PAGE_SIZE = 24;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? (value[0] ?? "") : (value ?? "")).trim();
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}): Promise<Metadata> {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const parsedPage = Number(first(sp.page) || "1");
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? Math.floor(parsedPage) : 1;
  const canonical =
    page > 1 ? `/categories/${slug}?page=${page}` : `/categories/${slug}`;
  const result = await getActiveCategoryBySlug(slug);
  if (!result.ok) {
    return { title: "Catégorie indisponible", robots: { index: false, follow: true } };
  }
  // Same rule as a product: a slug nobody has is a 404, decided before the body
  // streams, so a crawler never sees an empty category served with a 200.
  if (!result.data) notFound();

  const category = result.data;
  const title = `${category.name} au Maroc : acheter en ligne`;
  const description =
    category.productCount > 0
      ? `${category.productCount} produits ${category.name} à prix en dirhams chez Sallatix. Livraison partout au Maroc, paiement à la livraison.`
      : `${category.name} chez Sallatix : livraison partout au Maroc, paiement à la livraison.`;

  return {
    title,
    description,
    alternates: {
      canonical,
      languages: {
        "fr-MA": canonical,
        "ar-MA":
          page > 1
            ? `/ar/categories/${category.slug}?page=${page}`
            : `/ar/categories/${category.slug}`,
        "x-default": canonical,
      },
    },
    openGraph: {
      type: "website",
      siteName: "Sallatix",
      title,
      description,
      url: `/categories/${category.slug}`,
    },
  };
}

export default async function CategoryPage({
  locale = "fr",
  params,
  searchParams,
}: {
  locale?: Locale;
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const t = getT(locale);
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const parsedPage = Number(first(sp.page) || "1");
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? Math.floor(parsedPage) : 1;

  const categoryResult = await getActiveCategoryBySlug(slug);
  if (!categoryResult.ok) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-title font-semibold text-ink">{t.categories.unavailableTitle}</h1>
        <p className="mt-2 text-body text-sand-700">
          {t.categories.unavailable}
        </p>
        <Link href="/categories" className="mt-4 inline-block text-body font-medium text-brand-700">
          {t.categories.title}
        </Link>
      </main>
    );
  }
  if (!categoryResult.data) notFound();

  const category = categoryResult.data;
  const displayName = categoryName(locale, category);

  const [products, allCategories] = await Promise.all([
    listPublicProducts(page, PAGE_SIZE, { categorySlug: category.slug }),
    listActiveCategories(),
  ]);

  const items = products.ok ? products.data.items : [];
  const totalPages = products.ok ? products.data.totalPages : 1;
  const siblings = (allCategories.ok ? allCategories.data : [])
    .filter((c) => c.slug !== category.slug)
    .slice(0, 12);

  const structuredData = [
    breadcrumbJsonLd([
      { name: "Accueil", path: "/" },
      { name: "Catégories", path: "/categories" },
      { name: category.name, path: `/categories/${category.slug}` },
    ]),
    itemListJsonLd(
      category.name,
      items.map((p) => ({ name: p.name, path: `/products/${p.slug}` })),
    ),
  ];

  return (
    <main className="mx-auto max-w-[1320px] px-4 py-8 md:px-6 md:py-12 lg:px-10">
      <TrackCategory category={category.slug} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      <nav className="text-meta text-sand-600" aria-label="Fil d'Ariane">
        <Link href="/" className="transition-colors duration-150 hover:text-ink">
          {t.nav.home}
        </Link>
        {" / "}
        <Link href="/categories" className="transition-colors duration-150 hover:text-ink">
          {t.nav.categories}
        </Link>
        {" / "}
        <span className="text-ink">{displayName}</span>
      </nav>

      <header className="mt-5 max-w-[62ch]">
        <h1 className="font-display text-title font-semibold tracking-tight text-ink">
          {displayName}
        </h1>
        <p className="mt-2 text-body text-sand-700">
          {locale === "ar"
            ? category.productCount > 0
              ? `${category.productCount} منتج ${displayName} مختار في Sallatix بأسعار بالدرهم. التوصيل إلى جميع أنحاء المغرب، والدفع عند التسليم.`
              : "هذا القسم قيد إعادة التزويد."
            : category.productCount > 0
              ? `${category.productCount} produit${category.productCount === 1 ? "" : "s"} ${category.name} sélectionné${category.productCount === 1 ? "" : "s"} chez Sallatix, à prix en dirhams. Livraison partout au Maroc, paiement à la livraison.`
              : `Cette catégorie est en cours de réapprovisionnement.`}
        </p>
      </header>

      {!products.ok ? (
        <div className="mt-8 rounded-md border border-dashed border-sand-300 px-6 py-10 text-center text-body text-sand-600">
          {t.categories.unavailable}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-md border border-sand-200 bg-surface px-6 py-10 text-center text-body text-sand-600">
          {t.categories.empty}{" "}
          <Link href="/products" className="font-medium text-brand-600 hover:text-brand-700">
            {t.nav.products}
          </Link>
          .
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
          {items.map((product) => (
            <ProductTile
              key={product.id}
              product={product}
              locale={locale}
              sizes="(max-width: 639px) 46vw, (max-width: 1023px) 30vw, 23vw"
            />
          ))}
        </div>
      )}

      {totalPages > 1 ? (
        <nav className="mt-8 flex items-center justify-center gap-3 text-sm" aria-label="Pagination">
          {page > 1 ? (
            <Link
              href={`/categories/${category.slug}?page=${page - 1}`}
              className="inline-flex min-h-10 items-center rounded-sm border border-sand-300 px-3 text-body font-medium text-ink transition-colors duration-150 hover:bg-sand-100"
            >
              ← {t.categories.previous}
            </Link>
          ) : null}
          <span className="text-body text-sand-600">
            {t.categories.pageOf(page, totalPages)}
          </span>
          {page < totalPages ? (
            <Link
              href={`/categories/${category.slug}?page=${page + 1}`}
              className="inline-flex min-h-10 items-center rounded-sm border border-sand-300 px-3 text-body font-medium text-ink transition-colors duration-150 hover:bg-sand-100"
            >
              {t.categories.next} →
            </Link>
          ) : null}
        </nav>
      ) : null}

      {siblings.length > 0 ? (
        <section className="mt-14 border-t border-sand-200 pt-8">
          <h2 className="font-display text-title font-semibold tracking-tight text-ink">{t.categories.others}</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {siblings.map((sibling) => (
              <li key={sibling.id}>
                <Link
                  href={`/categories/${sibling.slug}`}
                  className="inline-block rounded-sm border border-sand-300 px-3 py-2 text-body text-ink transition-colors duration-150 hover:bg-sand-100"
                >
                  {categoryName(locale, sibling)}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/categories"
                className="inline-block rounded-sm border border-sand-300 px-3 py-2 text-body text-ink transition-colors duration-150 hover:bg-sand-100"
              >
                {t.categories.title}
              </Link>
            </li>
          </ul>
        </section>
      ) : null}
    </main>
  );
}
