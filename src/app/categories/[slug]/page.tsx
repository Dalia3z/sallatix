import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/product-card";
import {
  getActiveCategoryBySlug,
  listActiveCategories,
  listPublicProducts,
} from "@/lib/catalog/queries";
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
export const dynamic = "force-dynamic";

const PAGE_SIZE = 24;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? (value[0] ?? "") : (value ?? "")).trim();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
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
      ? `${category.productCount} produits ${category.name} à prix en dirhams chez Sallatix. Livraison partout au Maroc, paiement à la livraison. الدفع عند الاستلام.`
      : `${category.name} chez Sallatix : livraison partout au Maroc, paiement à la livraison. الدفع عند الاستلام.`;

  return {
    title,
    description,
    alternates: { canonical: `/categories/${category.slug}` },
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
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const parsedPage = Number(first(sp.page) || "1");
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? Math.floor(parsedPage) : 1;

  const categoryResult = await getActiveCategoryBySlug(slug);
  if (!categoryResult.ok) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-brand-950">Category unavailable</h1>
        <p className="mt-2 text-sm text-brand-900/70">
          We could not load this category. Please try again later.
        </p>
        <Link href="/categories" className="mt-4 inline-block text-sm font-medium text-brand-600">
          All categories
        </Link>
      </main>
    );
  }
  if (!categoryResult.data) notFound();

  const category = categoryResult.data;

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
    <main className="mx-auto max-w-7xl px-4 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      <nav className="text-sm text-brand-900/60" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-brand-900">
          Home
        </Link>
        {" / "}
        <Link href="/categories" className="hover:text-brand-900">
          Categories
        </Link>
        {" / "}
        <span className="text-brand-900">{category.name}</span>
      </nav>

      <header className="mt-4 max-w-3xl">
        <h1 className="text-2xl font-bold tracking-tight text-brand-950 sm:text-3xl">
          {category.name}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-brand-900/70">
          {category.productCount > 0
            ? `${category.productCount} produit${category.productCount === 1 ? "" : "s"} ${category.name} sélectionné${category.productCount === 1 ? "" : "s"} chez Sallatix, à prix en dirhams. Livraison partout au Maroc, paiement à la livraison.`
            : `Cette catégorie est en cours de réapprovisionnement.`}{" "}
          <span lang="ar" dir="rtl">
            الدفع عند الاستلام والتوصيل لجميع المدن المغربية.
          </span>
        </p>
      </header>

      {!products.ok ? (
        <div className="mt-8 rounded-xl border border-brand-100 bg-surface p-6 text-center text-sm text-brand-900/70">
          Could not load this category. Please try again later.
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-xl border border-brand-100 bg-surface p-6 text-center text-sm text-brand-900/70">
          Nothing is for sale in this category yet.{" "}
          <Link href="/products" className="font-medium text-brand-600 hover:text-brand-700">
            Browse all products
          </Link>
          .
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {totalPages > 1 ? (
        <nav className="mt-8 flex items-center justify-center gap-3 text-sm" aria-label="Pagination">
          {page > 1 ? (
            <Link
              href={`/categories/${category.slug}?page=${page - 1}`}
              className="rounded-lg border border-brand-200 px-3 py-2 font-medium text-brand-700 hover:bg-brand-50"
            >
              ← Previous
            </Link>
          ) : null}
          <span className="text-brand-900/60">
            Page {page} of {totalPages}
          </span>
          {page < totalPages ? (
            <Link
              href={`/categories/${category.slug}?page=${page + 1}`}
              className="rounded-lg border border-brand-200 px-3 py-2 font-medium text-brand-700 hover:bg-brand-50"
            >
              Next →
            </Link>
          ) : null}
        </nav>
      ) : null}

      {siblings.length > 0 ? (
        <section className="mt-12 border-t border-brand-100 pt-6">
          <h2 className="text-lg font-bold tracking-tight text-brand-950">Other categories</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {siblings.map((sibling) => (
              <li key={sibling.id}>
                <Link
                  href={`/categories/${sibling.slug}`}
                  className="inline-block rounded-full border border-brand-200 px-3 py-1.5 text-sm text-brand-800 hover:bg-brand-50"
                >
                  {sibling.name}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/categories"
                className="inline-block rounded-full border border-brand-200 px-3 py-1.5 text-sm text-brand-800 hover:bg-brand-50"
              >
                All categories
              </Link>
            </li>
          </ul>
        </section>
      ) : null}
    </main>
  );
}
