"use client";

import { useRouter } from "next/navigation";

/** Sort dropdown that updates the URL (server-rendered results). */
export function SortControl({ current }: { current: string }) {
  const router = useRouter();

  function onChange(e: React.ChangeEvent<HTMLSelectElement>): void {
    const url = new URL(window.location.href);
    url.searchParams.set("sort", e.target.value);
    url.searchParams.delete("page");
    router.push(url.pathname + url.search);
  }

  return (
    <select
      value={current}
      onChange={onChange}
      aria-label="Sort products"
      className="rounded-lg border border-brand-200 bg-surface px-3 py-2 text-sm text-brand-950 outline-none focus:border-brand-500"
    >
      <option value="newest">Newest</option>
      <option value="price-asc">Price: low to high</option>
      <option value="price-desc">Price: high to low</option>
    </select>
  );
}
