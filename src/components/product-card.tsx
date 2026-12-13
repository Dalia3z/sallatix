import Image from "next/image";
import Link from "next/link";
import { StarRating } from "@/components/star-rating";
import type { PublicProduct } from "@/lib/catalog/queries";
import { formatMinorUnits } from "@/lib/domain/money";

const CATEGORY_EMOJI: Record<string, string> = {
  electronics: "📱",
  "test-electronics": "📱",
  home: "🏠",
  "test-home-kitchen": "🏠",
  fashion: "👕",
  "test-fashion": "👕",
  beauty: "💄",
  "test-beauty": "💄",
  sports: "⚽",
  "test-sports": "⚽",
};

function discountPercent(priceMinor: number, salePriceMinor: number | null): number | null {
  if (!salePriceMinor || salePriceMinor >= priceMinor) return null;
  return Math.round(((priceMinor - salePriceMinor) / priceMinor) * 100);
}

/**
 * Professional, responsive product card. Pure CSS hover effects (no JS), so it
 * works as a server component and reuses the existing design tokens (brand-*,
 * surface).
 */
export function ProductCard({ product }: { product: PublicProduct }) {
  const emoji = (product.category && CATEGORY_EMOJI[product.category.slug]) ?? "🛍️";
  const discount = discountPercent(product.priceMinor, product.salePriceMinor);
  const effectivePrice =
    product.salePriceMinor && product.salePriceMinor < product.priceMinor
      ? product.salePriceMinor
      : product.priceMinor;

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-brand-100 bg-surface shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-brand-300 hover:shadow-pop"
    >
      {/* Visual (product image, or gradient fallback) */}
      <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-brand-50 via-surface to-brand-100">
        {product.images[0]?.objectKey ? (
          <Image
            src={product.images[0].objectKey}
            alt={product.images[0].altText ?? product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-500 group-hover:scale-110"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <span className="select-none text-6xl">{emoji}</span>
          </div>
        )}

        {discount ? (
          <span className="absolute left-3 top-3 rounded-full bg-red-500 px-2 py-0.5 text-xs font-bold text-white shadow-sm">
            -{discount}%
          </span>
        ) : null}

        {product.condition !== "NEW" ? (
          <span className="absolute right-3 top-3 rounded-full bg-brand-950/70 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
            {product.condition}
          </span>
        ) : null}
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-brand-950 transition-colors group-hover:text-brand-700">
          {product.name}
        </h3>
        <p className="mt-1 truncate text-xs text-brand-900/60">
          {product.brand ?? product.category?.name ?? "—"}
        </p>

        {product.reviews.length > 0 ? (
          <div className="mt-1 flex items-center gap-1">
            <StarRating
              value={
                product.reviews.reduce((s, r) => s + r.rating, 0) /
                product.reviews.length
              }
              className="text-xs"
            />
            <span className="text-xs text-brand-900/50">({product.reviews.length})</span>
          </div>
        ) : null}

        <div className="mt-auto pt-3">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-bold tracking-tight text-brand-700">
              {formatMinorUnits(effectivePrice, product.currency)}
            </span>
            {discount ? (
              <span className="text-xs text-brand-900/50 line-through">
                {formatMinorUnits(product.priceMinor, product.currency)}
              </span>
            ) : null}
          </div>
          <p className="mt-1 truncate text-xs text-brand-900/50">
            {product.merchant.name}
          </p>
          {product.deliveryFeeMinor == null || product.deliveryFeeMinor === 0 ? (
            <span className="mt-1.5 inline-block rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-medium text-brand-700">
              Free delivery
            </span>
          ) : (
            <span className="mt-1.5 inline-block rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-medium text-brand-700">
              Delivery {formatMinorUnits(product.deliveryFeeMinor, product.currency)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
