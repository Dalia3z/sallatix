import { ProductCard } from "@/components/product-card";
import type { PublicProduct } from "@/lib/catalog/queries";

/**
 * Horizontal, snap-scrolling product rail (swipe on touch, scroll on desktop).
 * Cards keep a fixed width so the row scrolls instead of squashing.
 */
export function ProductCarousel({ products }: { products: PublicProduct[] }) {
  if (products.length === 0) return null;
  return (
    <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {products.map((p) => (
        <div key={p.id} className="w-60 shrink-0 snap-start sm:w-64">
          <ProductCard product={p} />
        </div>
      ))}
    </div>
  );
}
