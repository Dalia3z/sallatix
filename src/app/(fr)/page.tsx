import { Link } from "@/components/locale-link";
import type { Metadata } from "next";
import { HomeHero } from "@/components/home-hero";
import {
  IconArrowRight,
  IconCash,
  IconReturn,
  IconTruck,
  IconGrid,
  categoryGlyph,
} from "@/components/icons";
import { ProductShelf } from "@/components/product-shelf";
import { SuggestedForYou } from "@/components/suggested-for-you";
import { SectionHead } from "@/components/section-head";
import {
  getProductsBySlugs,
  listActiveCategoriesWithCounts,
  listPublicProducts,
  listSaleProducts,
} from "@/lib/catalog/queries";
import { GIFT_COLLECTION } from "@/lib/catalog/gift-collection";
import { deliveryCopy } from "@/lib/commerce/delivery";
import { categoryName } from "@/lib/i18n/catalog-ar";
import { getT, type Locale } from "@/lib/i18n";

// Catalogue pages are cached at the edge and rebuilt in the background. The
// layout no longer reads the session, so this is safe: nothing on the page
// differs per visitor. Cart, checkout, account, order and admin stay dynamic.
export const revalidate = 300;

/** Articles in one home-page row, and the row count. */
const ROW_SIZE = 6;
const ROW_LIMIT = 6;
/** A rayon needs at least this many articles to earn a row of its own. */
const ROW_MIN = 3;

// The root layout supplies the title and description; the homepage is the one
// page that is the canonical version of itself.
export const metadata: Metadata = {
  alternates: {
    canonical: "/",
    languages: { "fr-MA": "/", "ar-MA": "/ar", "x-default": "/" },
  },
};

/**
 * The homepage.
 *
 * The page is a shop window built out of rows, in the order a first-time buyer
 * needs them:
 *
 *   1. the hero, which says what the shop is and gives one way in;
 *   2. the rayons, because a catalogue of 500+ articles is only usable if you
 *      can see its shape;
 *   3. what just arrived;
 *   4. what is cheaper right now;
 *   5. one row per rayon, six articles each, every row with its own way into the
 *      full listing - a shop window per aisle rather than one flat grid of
 *      everything;
 *   6. the terms of a cash-on-delivery order, once, at the end.
 *
 * Six per row is deliberate: enough that a row looks stocked, few enough that
 * the page still has a bottom. The "see more" link on each row is the way to
 * the rest of that aisle, so no row has to be complete.
 *
 * The previous version had seven blocks plus a second set of promises under the
 * hero, two competing "see everything" buttons, and a "track your order" panel
 * aimed at people who had already bought something. All of that is gone:
 * tracking lives in the account menu and the footer, and the delivery terms are
 * stated once. What is left is the shortest path from "what is this shop" to
 * "add it to the cart".
 */
export default async function Home({ locale = "fr" }: { locale?: Locale } = {}) {
  const t = getT(locale);
  // Two fixed shelves, then one row per rayon. The rows are fetched per category
  // rather than by slicing one page of everything, so a row is always that
  // aisle's newest articles and never a handful left over from another aisle.
  const [products, saleProducts, categories, giftProducts] = await Promise.all([
    listPublicProducts(1, ROW_SIZE),
    listSaleProducts(ROW_SIZE),
    listActiveCategoriesWithCounts(),
    getProductsBySlugs(GIFT_COLLECTION.products),
  ]);
  // The seasonal shelf: a curated selection, not a rayon, so it is its own row
  // that links to the collection page instead of a category.
  const gifts = giftProducts.ok ? giftProducts.data.slice(0, ROW_SIZE) : [];
  const giftCopy = locale === "ar" ? GIFT_COLLECTION.ar : GIFT_COLLECTION.fr;

  const newest = products.ok ? products.data.items : [];
  const reduced = saleProducts.ok ? saleProducts.data : [];
  const delivery = deliveryCopy(locale);

  // Two rows with the same name are one category to a buyer, and a category
  // with nothing to sell does not earn a tile above the products.
  const seenNames = new Set<string>();
  const uniqueCategories = (categories.ok ? categories.data : []).filter((c) => {
    const key = c.name.trim().toLowerCase();
    if (!key || seenNames.has(key)) return false;
    seenNames.add(key);
    return true;
  });
  // Seven real rayons plus the "everything" tile fill one row of eight on a
  // desktop and two rows of four on a phone, so the grid never ends ragged.
  const topCategories = [
    ...uniqueCategories.filter((c) => c.productCount > 0),
    ...uniqueCategories.filter((c) => c.productCount === 0),
  ].slice(0, 7);

  const totalProducts = products.ok ? products.data.total : 0;

  // One row per stocked rayon, biggest first. A rayon with two articles does
  // not earn a row of its own - it would read as an empty shelf - so it stays
  // in the grid above and in the full listing.
  const rowCategories = uniqueCategories
    .filter((c) => c.productCount >= ROW_MIN)
    .sort((a, b) => b.productCount - a.productCount)
    .slice(0, ROW_LIMIT);

  const rows = await Promise.all(
    rowCategories.map(async (category) => {
      const result = await listPublicProducts(1, ROW_SIZE, {
        categorySlug: category.slug,
      });
      const items = result.ok ? result.data.items : [];
      return { category, items };
    }),
  );

  // Three terms, one line each. The delivery line carries the fee the checkout
  // actually applies (read from the same rule that charges it), so the band can
  // never promise "livraison incluse" while a fee is being added.
  const facts = t.home.codFacts;
  const terms = [
    { Icon: IconTruck, title: facts[0]!.title, detail: `${facts[0]!.detail} · ${delivery.badge}` },
    { Icon: IconCash, title: facts[1]!.title, detail: facts[1]!.detail },
    { Icon: IconReturn, title: facts[2]!.title, detail: facts[2]!.detail },
  ];

  return (
    <main>
      <HomeHero />

      {/* The way into a catalogue this size: seven rayons, each with a glyph
          drawn for it, and one tile for the whole catalogue. No counts, no
          arrows, no second row of anything. */}
      {topCategories.length > 0 ? (
        <section className="mx-auto mt-12 max-w-[1320px] px-4 md:mt-16 md:px-6 lg:px-10">
          <SectionHead
            title={t.home.categoriesTitle}
            meta={t.home.categoriesMeta(topCategories.length, totalProducts)}
            href="/categories"
            linkLabel={t.home.categoriesAll}
            locale={locale}
          />
          <ul className="grid grid-cols-4 gap-2 sm:gap-3 md:grid-cols-8">
            {topCategories.map((category) => {
              const label = categoryName(locale, category);
              const Glyph = categoryGlyph(category.name);
              return (
                <li key={category.id}>
                  <Link
                    href={`/categories/${category.slug}`}
                    className="group flex h-full flex-col items-center justify-center gap-2 rounded-md border border-sand-200 bg-surface px-1.5 py-3.5 text-center transition-[border-color,background-color,transform] duration-150 ease-out-quad hover:-translate-y-0.5 hover:border-brand-300 hover:bg-brand-50 active:translate-y-0"
                  >
                    <Glyph className="h-6 w-6 shrink-0 text-brand-700 transition-transform duration-200 ease-out-quad group-hover:scale-110" />
                    <span className="line-clamp-2 text-meta font-medium leading-tight text-ink">
                      {label}
                    </span>
                  </Link>
                </li>
              );
            })}
            <li>
              <Link
                href="/categories"
                className="group flex h-full flex-col items-center justify-center gap-2 rounded-md border border-dashed border-sand-300 px-1.5 py-3.5 text-center transition-[border-color,background-color,transform] duration-150 ease-out-quad hover:-translate-y-0.5 hover:border-brand-400 hover:bg-brand-50 active:translate-y-0"
              >
                <IconGrid className="h-6 w-6 shrink-0 text-sand-500 transition-transform duration-200 ease-out-quad group-hover:scale-110" />
                <span className="text-meta font-medium leading-tight text-ink">
                  {t.home.categoriesAllTile}
                </span>
              </Link>
            </li>
          </ul>
        </section>
      ) : null}

      {!products.ok && !categories.ok ? (
        <section className="mx-auto mt-12 max-w-[1320px] px-4 md:mt-16 md:px-6 lg:px-10">
          <p className="rounded-md border border-dashed border-sand-300 px-6 py-10 text-center text-body text-sand-600">
            {t.home.unavailable}
          </p>
        </section>
      ) : newest.length === 0 ? (
        <section className="mx-auto mt-12 max-w-[1320px] px-4 md:mt-16 md:px-6 lg:px-10">
          <p className="rounded-md border border-sand-200 bg-surface px-6 py-10 text-center text-body text-sand-600">
            {t.home.empty}
          </p>
        </section>
      ) : (
        <>
          <ProductShelf
            title={t.home.newTitle}
            meta={t.home.newMeta(newest.length)}
            href="/products?sort=newest"
            linkLabel={t.home.newAll}
            products={newest}
            locale={locale}
            columns={6}
          />

          {/* What is cheaper right now, back as a band of its own. Hidden whole
              when nothing is reduced, rather than claiming a discount the
              catalogue does not have. */}
          {reduced.length > 0 ? (
            <ProductShelf
              title={t.home.dealsTitle}
              meta={t.home.dealsMeta(reduced.length)}
              href="/products"
              linkLabel={t.home.dealsAll}
              products={reduced}
              locale={locale}
              columns={6}
              band
            />
          ) : null}

          {/* The one block that differs per visitor, filled in the browser from
              what this visitor opened. Every row above it is the same for
              everyone and stays cacheable. */}
          <SuggestedForYou locale={locale} />

          {/* The gift collection, first: it is the seasonal shelf and it is the
              only row that links to a selection rather than to a rayon. */}
          {gifts.length > 0 ? (
            <ProductShelf
              title={giftCopy.name}
              meta={t.home.rowMeta(gifts.length)}
              href={`/${GIFT_COLLECTION.slug}`}
              linkLabel={t.home.rowSeeAll}
              products={gifts}
              locale={locale}
              columns={6}
            />
          ) : null}

          {/* A shop window per aisle: six articles, the rayon's name, and the
              way into the rest of it. Alternating bands keep the rows apart
              without a rule between every one of them. */}
          {rows.map(({ category, items }, index) => (
            <ProductShelf
              key={category.id}
              title={categoryName(locale, category)}
              meta={t.home.rowMeta(category.productCount)}
              href={`/categories/${category.slug}`}
              linkLabel={t.home.rowSeeAll}
              products={items}
              locale={locale}
              columns={6}
              band={index % 2 === 1}
            />
          ))}
        </>
      )}

      {/* The terms of a cash-on-delivery order, stated once. This is the block
          that replaces four separate panels about delivery, payment, returns
          and order tracking. */}
      <section className="on-dark mt-12 bg-ink text-white md:mt-20">
        <div className="mx-auto grid max-w-[1320px] items-center gap-8 px-4 py-12 md:grid-cols-12 md:gap-12 md:px-6 md:py-16 lg:px-10">
          <div className="md:col-span-6">
            <p className="text-meta font-semibold uppercase tracking-[0.14em] text-brand-300">
              {t.home.codEyebrow}
            </p>
            <h2 className="mt-3 text-balance font-display text-title font-semibold tracking-tight">
              {t.home.codTitle}
            </h2>
            <p className="mt-3 max-w-[46ch] text-body text-sand-200">{t.home.codBody}</p>
            <Link
              href="/delivery"
              className="group mt-6 inline-flex items-center gap-1.5 text-body font-medium text-brand-300 transition-colors duration-150 hover:text-brand-200"
            >
              {t.home.codLink}
              <IconArrowRight className="h-4 w-4 transition-transform duration-200 ease-out-quad group-hover:translate-x-0.5" />
            </Link>
          </div>

          <ul className="md:col-span-6 grid gap-5 md:pl-8">
            {terms.map(({ Icon, title, detail }) => (
              <li key={title} className="flex items-start gap-3.5">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-white/10">
                  <Icon className="h-5 w-5 text-brand-300" />
                </span>
                <div className="min-w-0">
                  <p className="text-body font-semibold text-white">{title}</p>
                  <p className="mt-0.5 text-meta text-sand-300">{detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
