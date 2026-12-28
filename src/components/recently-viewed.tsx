"use client";

import { useEffect, useState } from "react";
import { useT } from "@/components/locale-provider";
import { ProductTile, type TileProduct } from "@/components/product-tile";
import type { Locale } from "@/lib/i18n";
import { readViewedProducts } from "@/lib/personalization";

/**
 * "Recently viewed", from this browser's own history.
 *
 * The slugs are read from localStorage and sent to a route that returns current
 * data for them: the price on this rail is today's price, never a number kept
 * in storage, and a product that has gone out of stock or been unpublished
 * comes back empty and disappears from the rail.
 */
export function RecentlyViewed({
  locale,
  exclude,
  limit = 6,
}: {
  locale: Locale;
  /** The product being looked at, so it is not offered back to the visitor. */
  exclude?: string;
  limit?: number;
}) {
  const t = useT();
  const [items, setItems] = useState<TileProduct[]>([]);

  useEffect(() => {
    const slugs = readViewedProducts()
      .filter((slug) => slug !== exclude)
      .slice(0, limit);
    if (slugs.length === 0) return;

    let active = true;
    fetch(`/api/products/by-slugs?slugs=${encodeURIComponent(slugs.join(","))}`, {
      cache: "no-store",
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { items?: TileProduct[] } | null) => {
        if (active) setItems(data?.items ?? []);
      })
      .catch(() => {
        // The rail is a convenience; a failed fetch simply leaves it out.
      });
    return () => {
      active = false;
    };
  }, [exclude, limit]);

  if (items.length === 0) return null;

  return (
    <section className="mt-12">
      <h2 className="font-display text-lead font-semibold tracking-tight text-ink">
        {t.personalized.recentlyViewed}
      </h2>
      <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
        {items.map((product) => (
          <ProductTile
            key={product.id}
            product={product}
            locale={locale}
            sizes="(max-width: 639px) 46vw, (max-width: 1023px) 30vw, 23vw"
          />
        ))}
      </div>
    </section>
  );
}
