import type { Metadata } from "next";
import { Link } from "@/components/locale-link";
import { ProductTile } from "@/components/product-tile";
import { getProductsBySlugs } from "@/lib/catalog/queries";
import { GIFT_COLLECTION } from "@/lib/catalog/gift-collection";
import { getT, type Locale } from "@/lib/i18n";
import { siteSocial } from "@/lib/seo/social";

/**
 * The end-of-year gift collection.
 *
 * A page of its own rather than a category: the pieces keep their own category
 * and URL, and this page is a curated shop window over them. It is written the
 * way any indexable page here is - its own title, its own copy in both
 * languages, a canonical, the hreflang pair, an entry in the sitemap - so it can
 * be found on its own without competing with the product pages it lists.
 */
export const revalidate = 300;

const PATH = `/${GIFT_COLLECTION.slug}`;

export const metadata: Metadata = {
  title: `${GIFT_COLLECTION.fr.name} au Maroc`,
  description: GIFT_COLLECTION.fr.description,
  alternates: {
    canonical: PATH,
    languages: {
      "fr-MA": PATH,
      "ar-MA": `/ar${PATH}`,
      "x-default": PATH,
    },
  },
  openGraph: {
    type: "website",
    siteName: "Sallatix",
    title: `${GIFT_COLLECTION.fr.name} au Maroc`,
    description: GIFT_COLLECTION.fr.description,
    url: PATH,
    images: siteSocial().images,
  },
  twitter: siteSocial().twitter,
  // Same treatment as an indexable product page: said out loud, not left to the
  // crawler's default.
  robots: { index: true, follow: true },
};

export async function GiftCollectionView({ locale = "fr" }: { locale?: Locale }) {
  const t = getT(locale);
  const copy = locale === "ar" ? GIFT_COLLECTION.ar : GIFT_COLLECTION.fr;
  const result = await getProductsBySlugs(GIFT_COLLECTION.products);
  const products = result.ok ? result.data : [];

  return (
    <main className="mx-auto max-w-[1320px] px-4 py-8 md:px-6 md:py-12 lg:px-10">
      <nav className="text-meta text-sand-600" aria-label="Fil d'Ariane">
        <Link href="/" className="transition-colors duration-150 hover:text-ink">
          {t.nav.home}
        </Link>
        {" / "}
        <span className="text-ink">{copy.name}</span>
      </nav>

      <header className="mt-5 max-w-[62ch]">
        <h1 className="font-display text-title font-semibold tracking-tight text-ink">{copy.name}</h1>
        <p className="mt-3 text-body leading-relaxed text-sand-700">{copy.intro}</p>
      </header>

      {products.length === 0 ? (
        <div className="mt-8 rounded-md border border-sand-200 bg-surface px-6 py-10 text-center text-body text-sand-600">
          {t.categories.empty}{" "}
          <Link href="/products" className="font-medium text-brand-600 hover:text-brand-700">
            {t.nav.products}
          </Link>
          .
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
          {products.map((product) => (
            <ProductTile
              key={product.id}
              product={product}
              locale={locale}
              sizes="(max-width: 639px) 46vw, (max-width: 1023px) 30vw, 23vw"
            />
          ))}
        </div>
      )}

      <p className="mt-10 text-body text-sand-700">
        <Link href="/categories" className="font-medium text-brand-600 hover:text-brand-700">
          {t.nav.categories}
        </Link>
      </p>
    </main>
  );
}

export default function GiftCollectionPage() {
  return <GiftCollectionView locale="fr" />;
}
