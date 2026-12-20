"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BrandLoader } from "@/components/brand-loader";
import { ProductCard } from "@/components/product-card";
import type { PublicProduct } from "@/lib/catalog/queries";

/** Infinite-scroll product grid. Loads the next page as the sentinel enters. */
export function InfiniteProducts({
  initialItems,
  totalPages,
  queryString,
}: {
  initialItems: PublicProduct[];
  totalPages: number;
  queryString: string;
}) {
  const [items, setItems] = useState<PublicProduct[]>(initialItems);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(totalPages <= 1);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const loadMore = useCallback(async () => {
    if (loading || done) return;
    setLoading(true);
    try {
      const next = page + 1;
      const sep = queryString ? "&" : "";
      const res = await fetch(`/api/products?page=${next}${sep}${queryString}`);
      const data = (await res.json()) as {
        items?: PublicProduct[];
        totalPages?: number;
      };
      const newItems = data.items ?? [];
      if (newItems.length > 0) {
        setItems((prev) => [...prev, ...newItems]);
        setPage(next);
      }
      if ((data.totalPages ?? totalPages) <= next) setDone(true);
    } catch {
      // keep the sentinel active so the user can retry by scrolling again
    } finally {
      setLoading(false);
    }
  }, [page, done, loading, queryString, totalPages]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || done) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void loadMore();
      },
      { rootMargin: "300px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loadMore, done]);

  return (
    <div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
        {items.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
      {!done ? (
        <div
          ref={sentinelRef}
          className="mt-8 flex min-h-12 justify-center"
          aria-hidden={loading}
        >
          <BrandLoader className="h-10 w-10 text-brand-500" />
        </div>
      ) : null}
    </div>
  );
}
