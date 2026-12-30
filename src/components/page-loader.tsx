import { BrandLoader } from "@/components/brand-loader";

/**
 * What a route shows while it renders.
 *
 * The store's own S, the same mark the buttons and the navigation bar draw, in
 * the middle of the column. A skeleton was considered and rejected: the product
 * and category layouts differ enough that a fake one would move the moment the
 * real page arrived, and a placeholder that jumps reads as slower than one that
 * simply waits.
 */
export function PageLoader({ label = "Chargement…" }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      data-page-loader=""
      className="flex min-h-[55vh] items-center justify-center px-4 py-24"
    >
      <BrandLoader className="h-9 w-9 text-brand-600" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
