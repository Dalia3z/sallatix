"use client";

import { useRouter } from "next/navigation";
import { useT } from "@/components/locale-provider";
import { startNavigation } from "@/components/top-progress-bar";

/** Sort dropdown that updates the URL (server-rendered results). */
export function SortControl({ current }: { current: string }) {
  const t = useT();
  const router = useRouter();

  function onChange(e: React.ChangeEvent<HTMLSelectElement>): void {
    const url = new URL(window.location.href);
    url.searchParams.set("sort", e.target.value);
    url.searchParams.delete("page");
    // The router gives no sign that a navigation started: the listing is
    // server-rendered, so the select would sit there looking broken on a slow
    // connection. The progress bar is told directly.
    startNavigation();
    router.push(url.pathname + url.search);
  }

  return (
    <select
      value={current}
      onChange={onChange}
      aria-label={t.listing.sort}
      className="h-10 rounded-sm border border-sand-300 bg-surface px-3 text-body text-ink outline-none transition-colors duration-150 focus:border-brand-600"
    >
      <option value="newest">{t.listing.sortNewest}</option>
      <option value="price-asc">{t.listing.sortPriceAsc}</option>
      <option value="price-desc">{t.listing.sortPriceDesc}</option>
    </select>
  );
}
