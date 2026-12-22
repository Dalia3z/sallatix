import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { ProductCarousel } from "@/components/product-carousel";
import { HeroSlider } from "@/components/hero-slider";
import { listActiveCategoriesWithCounts, listPublicProducts } from "@/lib/catalog/queries";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [products, categories] = await Promise.all([
    listPublicProducts(1, 24),
    listActiveCategoriesWithCounts(),
  ]);

  const items = products.ok ? products.data.items : [];
  const trending = items.slice(0, 12);
  const fresh = items.slice(12, 24);

  // The homepage is not the category index: showing every category turned the
  // top of the page into a wall of near-identical tiles that pushed the
  // products off the first screen. Show a short, de-duplicated selection and
  // leave the full list to /products.
  const seenNames = new Set<string>();
  const uniqueCategories = (categories.ok ? categories.data : []).filter((c) => {
    const key = c.name.trim().toLowerCase();
    if (!key || seenNames.has(key)) return false;
    seenNames.add(key);
    return true;
  });
  const stocked = uniqueCategories.filter((c) => c.productCount > 0);
  const topCategories = [
    ...stocked,
    ...uniqueCategories.filter((c) => c.productCount === 0),
  ].slice(0, MAX_CATEGORY_TILES);

  return (
    <main>
      {/* Hero slider */}
      <HeroSlider />

      {/* Trust strip */}
      <section className="border-b border-brand-100 bg-surface">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 sm:grid-cols-4">
          <Feature emoji="🚚" title="Fast delivery" desc="Across all of Morocco" />
          <Feature emoji="🔒" title="Secure payment" desc="Cash on delivery" />
          <Feature emoji="↩️" title="Easy returns" desc="Buyer protection" />
          <Feature emoji="💬" title="Support 24/7" desc="We're here to help" />
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 py-10">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-brand-950">
              Shop by category
            </h2>
            <p className="mt-1 text-sm text-brand-900/60">
              Explore our curated collection across top categories.
            </p>
          </div>
          <Link
            href="/categories"
            className="shrink-0 text-sm font-medium text-brand-600 hover:text-brand-700"
          >
            All categories →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <CategoryCard href="/products" emoji="✨" name="All products" />
          {topCategories.map((c) => (
            <CategoryCard
              key={c.id}
              href={`/products?category=${c.slug}`}
              emoji={CATEGORY_EMOJI[c.slug]}
              name={c.name}
            />
          ))}
          <CategoryCard href="/categories" emoji="🗂" name="All categories" />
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
      className="group rounded-2xl border border-brand-100 bg-surface p-6 shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-lift"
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

/** How many category tiles the homepage shows before sending the buyer to /products. */
const MAX_CATEGORY_TILES = 10;

const CATEGORY_EMOJI: Record<string, string> = {
  electronics: "📱",
  "test-electronics": "📱",
  home: "🏠",
  "test-home-kitchen": "🏠",
  fashion: "👕",
  "test-fashion": "👕",
  beauty: "💄",
  "test-beauty": "💄",
  sports: "⚽",
  "test-sports": "⚽",
};

function Feature({
  emoji,
  title,
  desc,
}: {
  emoji: string;
  title: string;
  desc: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-xl">
        {emoji}
      </div>
      <div>
        <p className="text-sm font-semibold text-brand-950">{title}</p>
        <p className="text-xs text-brand-900/60">{desc}</p>
      </div>
    </div>
  );
}

function CategoryCard({
  emoji,
  name,
  href,
}: {
  emoji?: string;
  name: string;
  href: string;
}) {
  // Without artwork a category gets its initial, not the same shopping-bag
  // emoji as every other tile: a repeated placeholder icon reads as a broken
  // page.
  const initial = name.trim().charAt(0).toUpperCase();

  return (
    <Link
      href={href}
      className="group flex flex-col items-center gap-2 rounded-2xl border border-brand-100 bg-surface p-3 text-center shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-lift sm:p-4"
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-2xl transition-transform group-hover:scale-110 sm:h-12 sm:w-12">
        {emoji ? emoji : <span className="text-base font-bold text-brand-600">{initial}</span>}
      </span>
      <span className="line-clamp-2 min-h-[2rem] text-[11px] font-medium leading-tight text-brand-900 sm:text-xs">
        {name}
      </span>
    </Link>
  );
}


