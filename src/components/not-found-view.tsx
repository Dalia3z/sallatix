import { Link } from "@/components/locale-link";
import { ProductTile } from "@/components/product-tile";
import { listPublicProducts } from "@/lib/catalog/queries";
import { getT, localePath, type Locale } from "@/lib/i18n";

/**
 * The page a dead link lands on.
 *
 * It is a real page of the shop, not an apology: the same shell, the same
 * type and colour, a search field that goes to the catalogue, and four
 * articles underneath. A buyer who mistyped a URL is one click from buying
 * something; a bare "404 Not Found" is a dead end that reads like the shop is
 * broken.
 *
 * It is used from both trees, so it takes its language rather than reading it,
 * and every link goes through `localePath`: an Arabic 404 must not throw its
 * reader back into the French store.
 */
export async function NotFoundView({ locale }: { locale: Locale }) {
  const t = getT(locale);
  const products = await listPublicProducts(1, 4);
  const suggestions = products.ok ? products.data.items : [];

  return (
    <main className="mx-auto max-w-[1320px] px-4 py-12 md:px-6 md:py-20 lg:px-10">
      <div className="mx-auto max-w-2xl text-center">
        <p className="font-display text-[64px] font-semibold leading-none tracking-tight text-brand-700 md:text-[88px]">
          {t.notFound.code}
        </p>
        <h1 className="mt-4 font-display text-title font-semibold tracking-tight text-ink">
          {t.notFound.title}
        </h1>
        <p className="mx-auto mt-3 max-w-[46ch] text-body text-sand-700">{t.notFound.body}</p>

        <form
          action={localePath(locale, "/products")}
          method="get"
          className="mx-auto mt-7 flex max-w-md items-center gap-2"
        >
          <label htmlFor="not-found-search" className="sr-only">
            {t.notFound.searchLabel}
          </label>
          <input
            id="not-found-search"
            type="search"
            name="q"
            placeholder={t.notFound.searchPlaceholder}
            className="h-11 min-w-0 flex-1 rounded-sm border border-sand-300 bg-white px-3 text-body text-ink placeholder:text-sand-500 focus:border-brand-600 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex h-11 shrink-0 items-center rounded-sm bg-ink px-5 text-body font-semibold text-white transition-colors duration-150 hover:bg-brand-800"
          >
            {t.notFound.searchAction}
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex h-11 items-center rounded-sm border border-sand-300 px-5 text-body font-medium text-ink transition-colors duration-150 hover:bg-sand-100"
          >
            {t.notFound.home}
          </Link>
          <Link
            href="/products"
            className="inline-flex h-11 items-center rounded-sm border border-sand-300 px-5 text-body font-medium text-ink transition-colors duration-150 hover:bg-sand-100"
          >
            {t.notFound.allProducts}
          </Link>
        </div>
      </div>

      {suggestions.length > 0 ? (
        <section className="mt-14">
          <h2 className="text-center font-display text-subtitle font-semibold tracking-tight text-ink">
            {t.notFound.suggestions}
          </h2>
          <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-4">
            {suggestions.map((product) => (
              <ProductTile
                key={product.id}
                product={product}
                locale={locale}
                sizes="(max-width: 639px) 46vw, 22vw"
              />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
