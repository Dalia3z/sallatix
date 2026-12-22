/**
 * The one rule for what a buyer pays for a single unit of a product.
 *
 * There are two checkout paths (the cart at /checkout and the single-product
 * "Buy now" at /checkout/[slug]) plus the product page that advertises the
 * price. Each of them used to decide the sale price on its own, and the
 * "Buy now" path decided differently, so the storefront showed a discounted
 * price and charged the regular one. Keep the rule here and call it from every
 * surface that displays or charges a price.
 */

export interface PriceSource {
  priceMinor: number;
  salePriceMinor: number | null;
}

/**
 * Effective unit price in integer minor units.
 *
 * A sale price wins only when it is a real discount (positive and below the
 * regular price); anything else falls back to the regular price. A variant's
 * own price wins over the product price, matching the cart.
 */
export function resolveUnitPriceMinor(
  product: PriceSource,
  variantPriceMinor?: number | null,
): number {
  if (variantPriceMinor != null && variantPriceMinor > 0) {
    return variantPriceMinor;
  }
  if (
    product.salePriceMinor != null &&
    product.salePriceMinor > 0 &&
    product.salePriceMinor < product.priceMinor
  ) {
    return product.salePriceMinor;
  }
  return product.priceMinor;
}

/** True when the product is currently sold below its regular price. */
export function hasActiveSale(product: PriceSource): boolean {
  return (
    product.salePriceMinor != null &&
    product.salePriceMinor > 0 &&
    product.salePriceMinor < product.priceMinor
  );
}
