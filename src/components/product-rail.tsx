import { Link } from "@/components/locale-link";
import { ProductCard } from "@/components/product-card";
import type { Locale } from "@/lib/i18n";
import type { PublicProduct } from "@/lib/catalog/queries";

/**
 * A titled product rail: section heading, an optional one-line explanation, and
 * a "see all" link on the right, above a horizontally scrolling row.
 *
 * The heading-and-link pair on one line is how Jumia, Noon and Shein head every
 * shelf, and it is what makes a catalogue feel navigable rather than endless:
 * the row shows what exists, the link is the way into the full list.
 */
export function ProductRail({
  locale = "fr",
  title,
  subtitle,
  href,
  linkLabel,
  products,
}: {
  locale?: Locale;
  title: string;
  subtitle?: string;
  href: string;
  linkLabel: string;
  products: PublicProduct[];
}) {
  if (products.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-brand-950 sm:text-xl">
            {title}
          </h2>
          {subtitle ? (
            <p className="mt-0.5 text-xs text-brand-900/75 sm:text-sm">{subtitle}</p>
          ) : null}
        </div>
        <Link
          href={href}
          className="min-w-0 text-right text-sm font-medium text-brand-700 hover:text-brand-800 hover:underline"
        >
          {linkLabel} →
        </Link>
      </div>

      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-4">
        {products.map((p) => (
          <div
            key={p.id}
            className="w-[46%] min-w-[9.5rem] shrink-0 snap-start sm:w-56 lg:w-60"
          >
            <ProductCard product={p} locale={locale} />
          </div>
        ))}
      </div>
    </section>
  );
}
