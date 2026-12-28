"use client";

import { useEffect, useState } from "react";
import { Link } from "@/components/locale-link";
import { useT } from "@/components/locale-provider";
import { ProductTile, type TileProduct } from "@/components/product-tile";
import type { Locale } from "@/lib/i18n";
import { readViewedCategories } from "@/lib/personalization";

/**
 * "Suggested for you", computed in the browser from what this visitor opened.
 *
 * The home page itself is cached and identical for everyone; this block is the
 * only part that differs, and it differs only after it has loaded. A visitor
 * with no history sees nothing at all rather than a generic grid pretending to
 * be personal.
 *
 * A category is only ever a slug from the visitor's own storage, and the route
 * it calls returns published, approved, in-stock products only.
 */
export function SuggestedForYou({ locale }: { locale: Locale }) {
  const t = useT();
  const [items, setItems] = useState<TileProduct[] | null>(null);

  useEffect(() => {
    const categories = readViewedCategories();
    if (categories.length === 0) {
      setItems([]);
      return;
    }
    let active = true;
    fetch(`/api/recommendations?cats=${encodeURIComponent(categories.join(","))}&limit=8`, {
      cache: "no-store",
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { items?: TileProduct[] } | null) => {
        if (active) setItems(data?.items ?? []);
      })
      .catch(() => {
        if (active) setItems([]);
      });
    return () => {
      active = false;
    };
  }, []);

  // Nothing to say before the history has been read, and nothing to show to a
  // visitor who has not browsed yet.
  if (!items || items.length === 0) return null;

  return (
    <section className="mx-auto mt-12 max-w-[1320px] px-4 md:mt-16 md:px-6 lg:px-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-lead font-semibold tracking-tight text-ink">
            {t.personalized.suggestedTitle}
          </h2>
          <p className="mt-1 text-meta text-sand-600">{t.personalized.suggestedMeta(items.length)}</p>
        </div>
        <Link
          href="/products"
          className="text-body font-medium text-brand-700 transition-colors duration-150 hover:text-brand-800"
        >
          {t.personalized.seeAll}
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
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
