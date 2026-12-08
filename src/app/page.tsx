import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { ProductCarousel } from "@/components/product-carousel";
import { HeroSlider } from "@/components/hero-slider";
import { listActiveCategories, listPublicProducts } from "@/lib/catalog/queries";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [products, categories] = await Promise.all([
    listPublicProducts(1, 24),
    listActiveCategories(),
  ]);

  const items = products.ok ? products.data.items : [];
  const trending = items.slice(0, 12);
  const fresh = items.slice(12, 24);

  return (
    <main>
      {/* Hero slider */}
      <HeroSlider />

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 py-6">
        <div className="flex flex-wrap gap-2">
          <Link
            href="/products"
            className="rounded-full border border-brand-200 bg-surface px-4 py-2 text-sm font-medium text-brand-900 hover:border-brand-400"
          >
            All
          </Link>
          {categories.ok
            ? categories.data.map((c) => (
                <Link
                  key={c.id}
                  href={`/products?category=${c.slug}`}
                  className="rounded-full border border-brand-200 bg-surface px-4 py-2 text-sm font-medium text-brand-900 hover:border-brand-400"
                >
                  {c.name}
                </Link>
              ))
            : null}
        </div>
      </section>

      {!products.ok ? (
        <section className="mx-auto max-w-7xl px-4 pb-12">
          <div className="rounded-xl border border-dashed border-brand-200 bg-surface p-10 text-center text-sm text-brand-900/70">
            The catalog is temporarily unavailable. Please try again later.
          </div>
        </section>
      ) : items.length === 0 ? (
        <section className="mx-auto max-w-7xl px-4 pb-12">
          <div className="rounded-xl border border-brand-100 bg-surface p-10 text-center text-sm text-brand-900/70">
            No products have been published yet.
          </div>
        </section>
      ) : (
        <>
          {/* Trending — horizontal scroll */}
          <section className="mx-auto max-w-7xl px-4 pb-10">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold tracking-tight text-brand-950">
                Trending now
              </h2>
              <Link
                href="/products"
                className="text-sm font-medium text-brand-600 hover:text-brand-700"
              >
                View all →
              </Link>
            </div>
            <ProductCarousel products={trending} />
          </section>

          {/* Fresh arrivals — fixed grid */}
          {fresh.length > 0 ? (
            <section className="mx-auto max-w-7xl px-4 pb-12">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-xl font-bold tracking-tight text-brand-950">
                  Fresh arrivals
                </h2>
                <Link
                  href="/products"
                  className="text-sm font-medium text-brand-600 hover:text-brand-700"
                >
                  View all →
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {fresh.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </section>
          ) : null}
        </>
      )}

      {/* Join as buyer / seller / livreur */}
      <section className="border-t border-brand-100 bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-12">
          <h2 className="text-center text-2xl font-bold tracking-tight text-brand-950">
            Join Sallatix
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-center text-sm text-brand-900/70">
            Create an account and get started in minutes.
          </p>
          <div className="mx-auto mt-8 grid max-w-4xl gap-4 sm:grid-cols-3">
            <RoleCard
              emoji="🛍️"
              title="Buyer"
              description="Shop products, track your orders and save your cart."
              href="/register?role=buyer"
            />
            <RoleCard
              emoji="🏪"
              title="Seller"
              description="Open your store, list products and grow your business."
              href="/register?role=seller"
            />
            <RoleCard
              emoji="🚚"
              title="Livreur"
              description="Deliver orders and earn with the Sallatix network."
              href="/register?role=carrier_operator"
            />
          </div>
        </div>
      </section>
    </main>
  );
}

function RoleCard({
  emoji,
  title,
  description,
  href,
}: {
  emoji: string;
  title: string;
  description: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="group rounded-2xl border border-brand-100 bg-surface p-6 shadow-sm transition-colors hover:border-brand-400"
    >
      <div className="text-3xl">{emoji}</div>
      <h3 className="mt-3 text-lg font-semibold text-brand-950 group-hover:text-brand-700">
        {title}
      </h3>
      <p className="mt-1 text-sm text-brand-900/70">{description}</p>
      <span className="mt-4 inline-block text-sm font-medium text-brand-600">
        Create account →
      </span>
    </Link>
  );
}


