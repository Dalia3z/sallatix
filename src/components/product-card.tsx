import Image from "next/image";
import Link from "next/link";
import { StarRating } from "@/components/star-rating";
import type { PublicProduct } from "@/lib/catalog/queries";
import { resolveUnitPriceMinor } from "@/lib/catalog/price";
import { deliveryCopy } from "@/lib/commerce/delivery";
import { formatMoney } from "@/lib/domain/money";
import { getT, localePath, type Locale } from "@/lib/i18n";
import { categoryNameAr, localizedProductName } from "@/lib/i18n/catalog-ar";

function discountPercent(priceMinor: number, salePriceMinor: number | null): number | null {
  if (!salePriceMinor || salePriceMinor >= priceMinor) return null;
  return Math.round(((priceMinor - salePriceMinor) / priceMinor) * 100);
}

/**
 * Product card, built to the pattern the large stores use on a catalogue grid:
 * a square photo on a plain background, the name on two lines, then price,
 * then what it costs to get it (delivery), and nothing else competing for
 * attention.
 *
 * Deliberate choices, taken from looking at Jumia, Noon, Electroplanet and
 * Shein rather than invented:
 *  - the photo is contained, not cropped: these are supplier photos that often
 *    carry a caption or a second view at the edge, and cropping cut them;
 *  - the discount is a small chip on the photo, never a giant banner;
 *  - the line under the price is the delivery term the store actually applies
 *    (read from the same rule the checkout charges), because that is the
 *    question a Moroccan buyer asks before the price;
 *  - no rating is shown when there are no reviews, and no "X sold" claim is
 *    made at all: the store has no such data to show.
 */
export function ProductCard({
  product,
  locale = "fr",
}: {
  product: PublicProduct;
  locale?: Locale;
}) {
  const t = getT(locale);
  const name = localizedProductName(locale, product);
  const CONDITION_LABEL: Record<string, string> = {
    NEW: t.card.conditionNew,
    USED: t.card.conditionUsed,
    REFURBISHED: t.card.conditionRefurbished,
  };
  const discount = discountPercent(product.priceMinor, product.salePriceMinor);
  // The same rule the product page, the checkout and the cart charge by. A card
  // that decided this itself is how a grid can advertise a price the product
  // page does not show.
  const effectivePrice = resolveUnitPriceMinor(product);
  const condition = CONDITION_LABEL[product.condition] ?? product.condition;
  const reviewCount = product.reviewCount ?? product.reviews.length;
  const averageRating =
    product.ratingAverage !== undefined
      ? product.ratingAverage
      : product.reviews.length > 0
        ? product.reviews.reduce((s, r) => s + r.rating, 0) / product.reviews.length
        : null;

  return (
    <Link
      href={localePath(locale, `/products/${product.slug}`)}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-brand-100 bg-surface transition-shadow duration-200 hover:border-brand-200 hover:shadow-lift"
    >
      <div className="relative aspect-square overflow-hidden bg-white">
        {product.images[0]?.objectKey ? (
          <Image
            src={product.images[0].objectKey}
            alt={product.images[0].altText ?? name}
            fill
            sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 22vw"
            className="object-contain p-2 transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-brand-50">
            <span className="select-none text-2xl font-bold text-brand-300">
              {name.trim().charAt(0).toUpperCase()}
            </span>
          </div>
        )}

        {discount ? (
          <span className="absolute left-2 top-2 rounded bg-red-600 px-1.5 py-0.5 text-[11px] font-bold text-white">
            −{discount} %
          </span>
        ) : null}
        {product.condition !== "NEW" ? (
          <span className="absolute right-2 top-2 rounded bg-brand-950/75 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
            {condition}
          </span>
        ) : null}
      </div>

      <div className="@container flex flex-1 flex-col p-3">
        <h2 className="line-clamp-2 @max-[8em]:line-clamp-4 max-[360px]:line-clamp-4 min-h-[2.5rem] text-[13px] font-medium leading-snug text-brand-950 group-hover:text-brand-700 sm:text-sm">
          {name}
        </h2>

        {averageRating != null ? (
          <div className="mt-1 flex items-center gap-1">
            <StarRating value={averageRating} className="text-[11px]" locale={locale} />
            <span className="text-[11px] text-brand-900/75">
              ({reviewCount})
            </span>
          </div>
        ) : null}

        <div className="mt-auto pt-2">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-base font-bold tracking-tight text-brand-800 sm:text-lg">
              {formatMoney(effectivePrice, product.currency, locale)}
            </span>
            {discount ? (
              <span className="text-[11px] text-brand-900/45 line-through">
                {formatMoney(product.priceMinor, product.currency, locale)}
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 line-clamp-2 text-[11px] text-brand-900/75">
            {product.category ? categoryNameAr(product.category) : t.card.viewProduct}
          </p>
          <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-brand-700">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-3 w-3"
              aria-hidden
            >
              <path d="M1 3h15v13H1zM16 8h4l3 3v5h-7" />
              <circle cx="5.5" cy="18.5" r="2.5" />
              <circle cx="18.5" cy="18.5" r="2.5" />
            </svg>
            {deliveryCopy(locale).badge}
          </p>
        </div>
      </div>
    </Link>
  );
}
