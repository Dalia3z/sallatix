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
import { categoryName, localizedProductName } from "@/lib/i18n/catalog-ar";
import { TrackCategory } from "@/components/track-view";
import {
import { siteSocial } from "@/lib/seo/social";
import { probeImageSize, productImageUrl } from "@/lib/seo/product-seo";
import { listPublicProducts } from "@/lib/catalog/queries";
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

/** Where page n of a category lives. Page one is the category itself. */
export function categoryPagePath(slug: string, page: number): string {
  return page > 1 ? `/categories/${slug}/page/${page}` : `/categories/${slug}`;
}

/** A page number from a URL segment, or 1 when it is not a positive integer. */
export function parsePageNumber(value: string | undefined): number {
  const parsed = Number((value ?? "").trim() || "1");
  return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 1;
}

/**
 * Title, description and canonical for one page of a category.
 *
 * The page number is an argument, not something read off the query string: the
 * base route and the `/page/<n>` route both call this, and neither of them
 * touches `searchParams`. That is what lets the base page be rendered once and
 * cached at the edge instead of being rebuilt for every visitor.
 */
export async function categoryMetadata(slug: string, page = 1): Promise<Metadata> {
  const canonical =
    page > 1 ? `/categories/${slug}/page/${page}` : `/categories/${slug}`;
  const result = await getActiveCategoryBySlug(slug);
  if (!result.ok) {
    return { title: "Catégorie indisponible", robots: { index: false, follow: true } };
  }
  // Same rule as a product: a slug nobody has is a 404, decided before the body
  // streams, so a crawler never sees an empty category served with a 200.
  if (!result.data) notFound();

  const category = result.data;
  const title =
    page > 1
      ? `${category.name} au Maroc : acheter en ligne (page ${page})`
      : `${category.name} au Maroc : acheter en ligne`;
  const description =
    category.productCount > 0
      ? `${category.productCount} produits ${category.name} à prix en dirhams chez Sallatix. Livraison partout au Maroc, paiement à la livraison.`
      : `${category.name} chez Sallatix : livraison partout au Maroc, paiement à la livraison.`;

  // The category's own first product photo, so a shared link shows what is
  // actually in the rayon rather than the shop's hero.
  const firstPage = await listPublicProducts(1, 1, { categorySlug: category.slug });
  const cover = firstPage.ok ? firstPage.data.items[0]?.images[0] ?? null : null;
  const coverUrl = cover ? productImageUrl(cover.objectKey) : null;
  const coverSize = coverUrl ? await probeImageSize(coverUrl) : null;
  const cardImages = coverUrl
    ? [
        {
          url: coverUrl,
          alt: cover?.altText ?? category.name,
          ...(coverSize ? { width: coverSize.width, height: coverSize.height } : {}),
        },
      ]
    : siteSocial().images;

  return {
    title,
    description,
    alternates: {
      canonical,
      languages: {
        "fr-MA": canonical,
        "ar-MA":
          page > 1
            ? `/ar/categories/${category.slug}/page/${page}`
            : `/ar/categories/${category.slug}`,
        "x-default": canonical,
      },
    },
    openGraph: {
      type: "website",
      siteName: "Sallatix",
      title,
      description,
      url: canonical,
    images: cardImages,
  },
  twitter: siteSocial().twitter,
  };
}

/** Every category is rendered at build time, so the first visit is a cache hit. */
export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const result = await listActiveCategories();
  return result.ok ? result.data.map((category) => ({ slug: category.slug })) : [];
}

export async function CategoryView({
  locale = "fr",
  slug,
  page = 1,
}: {
  locale?: Locale;
  slug: string;
  page?: number;
}) {
  const t = getT(locale);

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
  // A page past the end is a 404, not an empty shelf served with a 200: Google
  // treats an empty page at a real URL as a thin page and keeps asking for it.
  if (products.ok && page > totalPages) notFound();
  const siblings = (allCategories.ok ? allCategories.data : [])
    .filter((c) => c.slug !== category.slug)
    .slice(0, 12);

  const structuredData = [
    breadcrumbJsonLd([
      { name: locale === "ar" ? "الرئيسية" : "Accueil", path: "/" },
      { name: locale === "ar" ? "الأقسام" : "Catégories", path: "/categories" },
      { name: displayName, path: `/categories/${category.slug}` },
    ]),
    // Structured data is read by machines but describes the page a reader is on,
    // so it speaks the same language: Arabic names on an Arabic page.
    itemListJsonLd(
      displayName,
      items.map((p) => ({ name: localizedProductName(locale, p), path: `/products/${p.slug}` })),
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
              href={categoryPagePath(category.slug, page - 1)}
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
              href={categoryPagePath(category.slug, page + 1)}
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

/** The French category page: page one only, rendered once and cached. */
export default async function FrenchCategoryRoute({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <CategoryView slug={slug} page={1} />;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return categoryMetadata(slug, 1);
}
