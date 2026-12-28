"use client";

import { useEffect } from "react";
import { recordCategoryView, recordProductView } from "@/lib/personalization";

/**
 * Records that this browser opened a product (and, when it knows it, the
 * category that product belongs to).
 *
 * It renders nothing and runs after the page is on screen, so it cannot delay
 * the page, and the page it sits on stays static: no cookie is read, nothing is
 * sent to the server.
 */
export function TrackView({
  product,
  category,
}: {
  product?: string;
  category?: string | null;
}) {
  useEffect(() => {
    if (product) recordProductView(product);
    if (category) recordCategoryView(category);
  }, [product, category]);

  return null;
}

/** Records a category page visit, without a product. */
export function TrackCategory({ category }: { category: string }) {
  useEffect(() => {
    recordCategoryView(category);
  }, [category]);

  return null;
}
