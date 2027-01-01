import Image from "next/image";
import Link from "next/link";
import type { PublicProduct } from "@/lib/catalog/queries";
import { resolveUnitPriceMinor } from "@/lib/catalog/price";
import { deliveryCopy } from "@/lib/commerce/delivery";
import { formatMoney } from "@/lib/domain/money";
import { getT, localePath, type Locale } from "@/lib/i18n";
import { localizedProductName } from "@/lib/i18n/catalog-ar";

function discountPercent(priceMinor: number, salePriceMinor: number | null): number | null {
  if (!salePriceMinor || salePriceMinor >= priceMinor) return null;
  return Math.round(((priceMinor - salePriceMinor) / priceMinor) * 100);
}

/**
 * The homepage tile.
 *
 * It is not the `ProductCard` the listing pages use, on purpose: those pages
 * are being rebuilt in a later stage, and changing their card now would restyle
 * screens that were not part of this stage. This tile is what the catalogue
 * pages will move to.
 *
 * Three decisions, each one removing something:
 *  - no border and no shadow at rest. The photo sits on white, the words sit on
 *    the paper, and nothing is drawn around them. The only thing that moves is
 *    the photo, 3.5% closer, under the pointer;
 *  - the price is the one place the clay accent appears on a card, and it is
 *    the largest thing in the text block, because that is what a buyer scans;
 *  - the line under it is the delivery term the checkout actually applies, read
 *    from the same rule that charges the money, never a promise written twice.
 */
/**
 * What a tile needs. Narrower than PublicProduct on purpose: the rails that are
 * filled in the browser get their products from a JSON route, which carries
 * only these fields, and a tile that asked for the whole record could not be
 * used there without lying about the type.
 */
export type TileProduct = Pick<
  PublicProduct,
  | "id"
  | "name"
  | "slug"
  | "priceMinor"
  | "salePriceMinor"
  | "currency"
  | "condition"
  | "category"
  | "images"
  | "reviews"
> & { ratingAverage?: number | null; reviewCount?: number };

export function ProductTile({
  locale = "fr",
  product,
  sizes = "(max-width: 767px) 46vw, (max-width: 1279px) 22vw, 16vw",
}: {
  locale?: Locale;
  product: TileProduct;
  sizes?: string;
}) {
  const t = getT(locale);
  const name = localizedProductName(locale, product);
  const discount = discountPercent(product.priceMinor, product.salePriceMinor);
  // The product page's rule, called rather than copied: one price, one place.
  const effectivePrice = resolveUnitPriceMinor(product);
  const image = product.images[0];

  return (
    <Link
      href={localePath(locale, `/products/${product.slug}`)}
      className="group flex h-full flex-col transition-transform duration-150 ease-out-quad active:scale-[0.99]"
    >
      <div className="relative aspect-square overflow-hidden rounded-lg bg-white">
        {image?.objectKey ? (
          <Image
            src={image.objectKey}
            alt={locale === "ar" ? name : (image.altText ?? name)}
            fill
            sizes={sizes}
            className="object-contain p-3 transition-transform duration-[450ms] ease-out-quad group-hover:scale-[1.035]"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <span className="select-none font-display text-title font-semibold text-sand-300">
              {name.trim().charAt(0).toUpperCase()}
            </span>
          </div>
        )}

        {discount ? (
          <span className="absolute left-2 top-2 rounded-xs bg-clay-600 px-1.5 py-0.5 text-meta font-semibold tabular-nums text-white">
            −{discount} %
          </span>
        ) : null}
        {product.condition !== "NEW" ? (
          <span className="absolute right-2 top-2 rounded-xs bg-ink/85 px-1.5 py-0.5 text-meta font-medium uppercase tracking-wide text-white">
            {product.condition === "USED" ? "Occasion" : "Reconditionné"}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col pt-3">
        <h3 className="line-clamp-2 text-body font-medium leading-snug text-ink">
          {name}
        </h3>
        <div className="mt-auto pt-2">
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="tnum text-lead font-semibold text-clay-600">
              {formatMoney(effectivePrice, product.currency, locale)}
            </span>
            {discount ? (
              <span className="tnum text-meta text-sand-500 line-through">
                {formatMoney(product.priceMinor, product.currency, locale)}
              </span>
            ) : null}
          </p>
          <p className="mt-0.5 text-meta text-sand-600">{deliveryCopy(locale).badge}</p>
        </div>
      </div>
    </Link>
  );
}
