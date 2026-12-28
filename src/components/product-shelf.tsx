import { ProductTile } from "@/components/product-tile";
import type { Locale } from "@/lib/i18n";
import { SectionHead } from "@/components/section-head";
import type { PublicProduct } from "@/lib/catalog/queries";

/**
 * A shelf of products.
 *
 * On a phone it is one row that scrolls sideways with the next card peeking, so
 * a buyer sees eight products without eight screens of scrolling. From md up the
 * same markup becomes a plain grid, because a mouse should not have to drag a
 * catalogue.
 *
 * The columns are passed as a class from a fixed map: Tailwind only emits the
 * classes it can see, so a template string would silently produce nothing.
 */
const COLUMNS: Record<4 | 6, string> = {
  4: "md:grid-cols-4",
  6: "md:grid-cols-6",
};

export function ProductShelf({
  locale = "fr",
  title,
  meta,
  href,
  linkLabel,
  products,
  columns = 6,
  band = false,
}: {
  locale?: Locale;
  title: string;
  meta?: string;
  href: string;
  linkLabel: string;
  products: PublicProduct[];
  columns?: 4 | 6;
  /** Tint the whole row, so a page of rows reads as bands instead of one list. */
  band?: boolean;
}) {
  if (products.length === 0) return null;

  const body = (
    <>
      <SectionHead title={title} meta={meta} href={href} linkLabel={linkLabel} locale={locale} />
      <div
        className={`-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:grid md:gap-x-5 md:gap-y-8 md:overflow-visible md:px-0 ${COLUMNS[columns]}`}
      >
        {products.map((product) => (
          <div
            key={product.id}
            className="w-[46%] min-w-[9.5rem] shrink-0 snap-start md:w-auto md:min-w-0"
          >
            <ProductTile
              product={product}
              locale={locale}
              sizes={
                columns === 4
                  ? "(max-width: 767px) 46vw, (max-width: 1279px) 24vw, 21vw"
                  : "(max-width: 767px) 46vw, (max-width: 1279px) 22vw, 16vw"
              }
            />
          </div>
        ))}
      </div>
    </>
  );

  // A banded row carries its own breathing room and a tint, so consecutive
  // category rows alternate between paper and sand instead of running together.
  return band ? (
    <section className="mt-12 bg-sand-50 py-10 md:mt-16 md:py-12">
      <div className="mx-auto max-w-[1320px] px-4 md:px-6 lg:px-10">{body}</div>
    </section>
  ) : (
    <section className="mx-auto mt-12 max-w-[1320px] px-4 md:mt-16 md:px-6 lg:px-10">
      {body}
    </section>
  );
}
