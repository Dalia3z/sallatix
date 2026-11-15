import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { listActiveCategories, listPublicProducts } from "@/lib/catalog/queries";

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

  const [result, categories] = await Promise.all([
    listPublicProducts(page, 12, {
      query: q || undefined,
      categorySlug: category || undefined,
    }),
    listActiveCategories(),
  ]);

  const pageHref = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    params.set("page", String(p));
    return `/products?${params.toString()}`;
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-brand-950">Products</h1>
        <p className="mt-1 text-sm text-brand-900/70">
          Browse published products from verified sellers.
        </p>
      </header>

      <div className="flex gap-6">
        {/* Sidebar */}
        <aside className="hidden w-56 shrink-0 lg:block">
          <h2 className="text-sm font-semibold text-brand-950">Categories</h2>
          <ul className="mt-2 space-y-1 text-sm">
            <li>
              <Link
                href="/products"
                className={`block rounded-lg px-3 py-2 ${
                  !category
                    ? "bg-brand-50 font-medium text-brand-700"
                    : "text-brand-900/70 hover:bg-brand-50"
                }`}
              >
                All products
              </Link>
            </li>
            {categories.ok
              ? categories.data.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/products?category=${c.slug}`}
                      className={`block rounded-lg px-3 py-2 ${
                        category === c.slug
                          ? "bg-brand-50 font-medium text-brand-700"
                          : "text-brand-900/70 hover:bg-brand-50"
                      }`}
                    >
                      {c.name}
                    </Link>
                  </li>
                ))
              : null}
          </ul>
        </aside>

        {/* Content */}
        <div className="min-w-0 flex-1">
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
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                {result.data.items.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>

              <nav className="mt-8 flex items-center justify-between text-sm">
                {page > 1 ? (
                  <Link
                    href={pageHref(page - 1)}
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
                    href={pageHref(page + 1)}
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
        </div>
      </div>
    </main>
  );
}
