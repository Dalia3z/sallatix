import Link from "next/link";
import type { Metadata } from "next";
import { HomeHero } from "@/components/home-hero";
import { ProductCard } from "@/components/product-card";
import { ProductRail } from "@/components/product-rail";
import {
  listActiveCategoriesWithCounts,
  listPublicProducts,
  listSaleProducts,
} from "@/lib/catalog/queries";
import { deliveryCopy } from "@/lib/commerce/delivery";
import { t } from "@/lib/i18n";

// Catalogue pages are cached at the edge and rebuilt in the background. The
// layout no longer reads the session, so this is safe: nothing on the page
// differs per visitor. Cart, checkout, account, order and admin stay dynamic.
export const revalidate = 300;

// The root layout supplies the title and description; the homepage is the one
// page that is the canonical version of itself.
export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

/**
 * The homepage.
 *
 * The order of the sections is the order a first-time buyer needs them, which
 * is what Jumia, Noon, Electroplanet and Shein all do in their own way: say
 * what the shop is, show the way in (categories), show what is new, then earn
 * the order with the delivery and payment terms. There is no social proof
 * section, because the store has no review counts or customer numbers it could
 * honestly show; the terms take that space instead.
 */
export default async function Home() {
  const [products, categories, sale] = await Promise.all([
    listPublicProducts(1, 13),
    listActiveCategoriesWithCounts(),
    listSaleProducts(8),
  ]);

  const items = products.ok ? products.data.items : [];
  const newest = items.slice(0, 12);
  const reduced = sale.ok ? sale.data : [];
  const delivery = deliveryCopy();

  // Two rows with the same name are one category to a buyer, and a category
  // with nothing to sell does not earn a tile above the products.
  const seenNames = new Set<string>();
  const uniqueCategories = (categories.ok ? categories.data : []).filter((c) => {
    const key = c.name.trim().toLowerCase();
    if (!key || seenNames.has(key)) return false;
    seenNames.add(key);
    return true;
  });
  const topCategories = [
    ...uniqueCategories.filter((c) => c.productCount > 0),
    ...uniqueCategories.filter((c) => c.productCount === 0),
  ].slice(0, 8);

  const totalProducts = products.ok ? products.data.total : 0;

  return (
    <main>
      <HomeHero />

      {/* The three promises, in the buyer's own terms. Each one is a term the
          store applies and can point to: the delivery page, the returns page,
          and the checkout, which charges nothing before the parcel arrives. */}
      <section className="border-b border-brand-100 bg-surface">
        <ul className="mx-auto grid max-w-7xl grid-cols-1 divide-y divide-brand-100 px-4 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {t.home.promises.map((promise) => (
            <li key={promise.title} className="flex items-start gap-2.5 py-3 sm:px-4 sm:py-4">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="mt-0.5 h-4 w-4 shrink-0 text-brand-600"
                aria-hidden
              >
                <path d="M20 6L9 17l-5-5" />
              </svg>
              <div>
                <p className="text-[13px] font-semibold text-brand-950">{promise.title}</p>
                <p className="text-xs text-brand-900/75">{promise.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Categories: the way into a catalogue of this size. */}
      {topCategories.length > 0 ? (
        <section className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-brand-950 sm:text-xl">
                {t.home.categoriesTitle}
              </h2>
              <p className="mt-0.5 text-xs text-brand-900/75 sm:text-sm">
                {t.home.categoriesSubtitle}
              </p>
            </div>
            <Link
              href="/categories"
              className="min-w-0 text-right text-sm font-medium text-brand-700 hover:text-brand-800 hover:underline"
            >
              {t.home.categoriesAll} →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
            {topCategories.map((category) => (
              <Link
                key={category.id}
                href={`/categories/${category.slug}`}
                className="group flex items-center justify-between gap-3 rounded-xl border border-brand-100 bg-surface px-4 py-3 transition-colors hover:border-brand-300 hover:bg-brand-50/40"
              >
                <span className="min-w-0">
                  <span className="line-clamp-2 max-[360px]:line-clamp-4 block text-sm font-semibold leading-snug text-brand-950">
                    {category.name}
                  </span>
                  <span className="mt-0.5 block text-xs text-brand-900/75">
                    {t.home.productsCount(category.productCount)}
                  </span>
                </span>
                <span
                  aria-hidden
                  className="shrink-0 text-brand-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600"
                >
                  →
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {!products.ok ? (
        <section className="mx-auto max-w-7xl px-4 pb-12">
          <div className="rounded-xl border border-dashed border-brand-200 bg-surface p-10 text-center text-sm text-brand-900/75">
            {t.home.unavailable}
          </div>
        </section>
      ) : items.length === 0 ? (
        <section className="mx-auto max-w-7xl px-4 pb-12">
          <div className="rounded-xl border border-brand-100 bg-surface p-10 text-center text-sm text-brand-900/75">
            {t.home.empty}
          </div>
        </section>
      ) : (
        <>
          <ProductRail
            title={t.home.newTitle}
            subtitle={t.home.newSubtitle}
            href="/products?sort=newest"
            linkLabel={t.home.newAll}
            products={newest}
          />

          {reduced.length > 0 ? (
            <section className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
              <div className="mb-4 flex items-end justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-brand-950 sm:text-xl">
                    {t.home.dealsTitle}
                  </h2>
                  <p className="mt-0.5 text-xs text-brand-900/75 sm:text-sm">
                    {t.home.dealsSubtitle}
                  </p>
                </div>
                <Link
                  href="/products"
                  className="min-w-0 text-right text-sm font-medium text-brand-700 hover:text-brand-800 hover:underline"
                >
                  {t.home.dealsAll} →
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
                {reduced.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </section>
          ) : null}

          {totalProducts > newest.length ? (
            <div className="mx-auto max-w-7xl px-4 pb-4">
              <Link
                href="/products"
                className="flex items-center justify-center rounded-xl border border-brand-200 bg-surface px-4 py-3 text-sm font-semibold text-brand-800 transition-colors hover:border-brand-400 hover:bg-brand-50"
              >
                {t.home.newAll} ({totalProducts})
              </Link>
            </div>
          ) : null}
        </>
      )}

      {/* Delivery and payment: the two questions that decide a cash-on-delivery
          order, answered with the store's own terms and linked to the pages that
          spell them out. */}
      <section className="border-y border-brand-100 bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:py-10">
          <h2 className="text-lg font-bold tracking-tight text-brand-950 sm:text-xl">
            {t.home.deliveryTitle}
          </h2>
          <p className="mt-1 max-w-2xl text-xs text-brand-900/75 sm:text-sm">
            {t.home.deliverySubtitle}
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-brand-100 bg-surface-muted p-4">
              <h3 className="text-sm font-semibold text-brand-950">
                {t.checkout.payment}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-brand-900/75">
                {t.checkout.payWhenDelivered}
              </p>
            </div>
            <div className="rounded-xl border border-brand-100 bg-surface-muted p-4">
              <h3 className="text-sm font-semibold text-brand-950">
                {t.product.delivery}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-brand-900/75">
                {delivery.feeParagraph}
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
            <Link href="/delivery" className="text-brand-700 hover:underline">
              {t.home.deliveryLinks} →
            </Link>
            <Link href="/returns" className="text-brand-700 hover:underline">
              {t.home.returnsLinks} →
            </Link>
          </div>
        </div>
      </section>

      {/* Order tracking: true, and the one thing a cash-on-delivery buyer needs
          after ordering. */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:py-10">
        <div className="rounded-2xl border border-brand-100 bg-surface p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl">
              <h2 className="text-lg font-bold tracking-tight text-brand-950 sm:text-xl">
                {t.home.trackTitle}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-brand-900/75">
                {t.home.trackBody}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Link
                href="/register"
                className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
              >
                {t.home.trackPrimary}
              </Link>
              <Link
                href="/account/orders"
                className="rounded-lg border border-brand-200 px-4 py-2.5 text-sm font-medium text-brand-900 hover:bg-brand-50"
              >
                {t.home.trackSecondary}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
