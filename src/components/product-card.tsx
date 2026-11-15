import Link from "next/link";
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
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-brand-100 bg-surface shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-brand-300 hover:shadow-xl"
    >
      {/* Visual (gradient placeholder until real images exist) */}
      <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-gradient-to-br from-brand-50 via-surface to-brand-100">
        <span className="select-none text-6xl transition-transform duration-500 group-hover:scale-110">
          {emoji}
        </span>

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
        </div>
      </div>
    </Link>
  );
}
