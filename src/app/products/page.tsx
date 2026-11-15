import type { Metadata } from "next";
import Link from "next/link";
import { listPublicProducts } from "@/lib/catalog/queries";
import { formatMinorUnits } from "@/lib/domain/money";

export const metadata: Metadata = { title: "Products" };

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string; category?: string }>;
}) {
  const sp = await searchParams;
  const parsed = Number(sp.page ?? "1");
  const page = Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 1;
  const q = String(sp.q ?? "").trim();
  const category = String(sp.category ?? "").trim();

  const result = await listPublicProducts(page, 12, {
    query: q || undefined,
    categorySlug: category || undefined,
  });

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-brand-950">Products</h1>
        <p className="mt-1 text-sm text-brand-900/70">
          Browse published products from verified sellers.
        </p>
      </header>

      {!result.ok ? (
        <div className="rounded-xl border border-dashed border-brand-200 bg-surface p-10 text-center text-sm text-brand-900/70">
          The catalog is temporarily unavailable. Please try again later.
        </div>
      ) : result.data.items.length === 0 ? (
        <div className="rounded-xl border border-brand-100 bg-surface p-10 text-center text-sm text-brand-900/70">
          No products have been published yet.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {result.data.items.map((p) => (
              <Link
                key={p.id}
                href={`/products/${p.slug}`}
                className="rounded-xl border border-brand-100 bg-surface p-5 shadow-sm transition-colors hover:border-brand-300"
              >
                <h2 className="font-semibold text-brand-950">{p.name}</h2>
                <p className="mt-1 text-sm text-brand-900/60">
                  {p.brand ?? "—"}
                </p>
                <p className="mt-3 text-lg font-semibold text-brand-700">
                  {formatMinorUnits(p.priceMinor, p.currency)}
                </p>
                <p className="mt-2 text-xs text-brand-900/50">
                  {p.merchant.name}
                </p>
              </Link>
            ))}
          </div>

          <nav className="mt-8 flex items-center justify-between text-sm">
            {page > 1 ? (
              <Link
                href={`/products?page=${page - 1}`}
                className="rounded-lg border border-brand-200 px-3 py-2 text-brand-900 hover:bg-brand-50"
              >
                Previous
              </Link>
            ) : (
              <span />
            )}
            <span className="text-brand-900/60">
              Page {result.data.page} of {result.data.totalPages}
            </span>
            {page < result.data.totalPages ? (
              <Link
                href={`/products?page=${page + 1}`}
                className="rounded-lg border border-brand-200 px-3 py-2 text-brand-900 hover:bg-brand-50"
              >
                Next
              </Link>
            ) : (
              <span />
            )}
          </nav>
        </>
      )}
    </main>
  );
}
