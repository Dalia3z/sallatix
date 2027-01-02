import { cache } from "react";
import Image from "next/image";
import type { Metadata } from "next";
import { Link } from "@/components/locale-link";
import { notFound } from "next/navigation";
import { AddToCartForm } from "@/components/add-to-cart-form";
import { ProductTile } from "@/components/product-tile";
import { ProductGallery } from "@/components/product-gallery";
import { IconWhatsapp } from "@/components/icons";
import { whatsappLink, WHATSAPP_LINK_ATTRS } from "@/lib/commerce/whatsapp";
import { RecentlyViewed } from "@/components/recently-viewed";
import { TrackView } from "@/components/track-view";
import { StarRating } from "@/components/star-rating";
import { ProductSpecs } from "@/components/product-specs";
import { isIndexable } from "@/lib/seo/indexability";
import { hasActiveSale, resolveUnitPriceMinor } from "@/lib/catalog/price";
import { prisma } from "@/lib/db";
import {
  getArchivedProductBySlug,
  getPublicProductBySlug,
  listActiveCategories,
  listRelatedProducts,
} from "@/lib/catalog/queries";
import { deliveryDisplayLabel } from "@/lib/commerce/delivery";
import { formatMoney } from "@/lib/domain/money";
import { probeImageSize, productImageUrl, productMetaDescription } from "@/lib/seo/product-seo";
import {
  breadcrumbJsonLd,
  productJsonLd,
  serializeJsonLd,
} from "@/lib/seo/structured-data";
import { absoluteUrl } from "@/lib/site-url";
import { getT, type Locale } from "@/lib/i18n";
import {
  categoryName,
  localizedProductName,
  productDescriptionAr,
  productDescriptionFr,
} from "@/lib/i18n/catalog-ar";

const getProduct = cache((slug: string) => getPublicProductBySlug(slug));

// Catalogue pages are cached at the edge and rebuilt in the background. The
// layout no longer reads the session, so this is safe: nothing on the page
// differs per visitor. Cart, checkout, account, order and admin stay dynamic.
//
// The export sits after the imports on purpose: the two pages that cached on the
// first try both declare it that way, and this file did not cache while it was
// interleaved with them.
export const revalidate = 60;

// Prerender the whole catalogue at build time so a product page is served from
// the edge on its very first visit instead of being rendered for that visitor.
// A product added after the build still works: dynamicParams is on by default,
// so it is generated on demand and cached the same way.
//
// This used to stop at 60, on the reasoning that each prerendered page probes its
// cover image and the cap was build minutes. The effect on a shop with almost no
// traffic was the opposite of what the cap saved: nearly every product a visitor
// opened was past the sixtieth and cost a cold render. The cap is the whole
// catalogue now, and the build pays for it once instead of every visitor.
export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  try {
    return await prisma.product.findMany({
      where: { status: "PUBLISHED", moderationStatus: "APPROVED" },
      select: { slug: true },
      orderBy: { createdAt: "desc" },
      take: 2000,
    });
  } catch {
    // A database that is not reachable during the build is not a build failure:
    // every product page is then generated on demand.
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await getProduct(slug);
  if (!result.ok) {
    return { title: "Produit indisponible", robots: { index: false, follow: true } };
  }
  // A slug that does not exist is a real 404, not an error page served with a
  // 200. The status has to be decided here: once the page body starts streaming
  // the response has already gone out as 200 and a crawler would index a soft
  // 404. A database that is briefly unreachable is a different thing — that page
  // stays reachable but asks crawlers not to trust it yet.
  if (!result.data) {
    // Archived, not deleted: the URL stays alive, but it is not a page to index.
    const archived = await getArchivedProductBySlug(slug);
    if (!archived.ok || !archived.data) notFound();
    return {
      title: `${archived.data.name} – n'est plus disponible`,
      description:
        "Ce produit ne fait plus partie du catalogue Sallatix. Découvrez les articles du même rayon, livrés partout au Maroc avec paiement à la livraison.",
      robots: { index: false, follow: true },
      alternates: {
        canonical: absoluteUrl(`/products/${slug}`),
        languages: {
          "fr-MA": absoluteUrl(`/products/${slug}`),
          "ar-MA": absoluteUrl(`/ar/products/${slug}`),
          "x-default": absoluteUrl(`/products/${slug}`),
        },
      },
    };
  }

  const product = result.data;
  const cover = product.images[0] ?? null;
  const coverUrl = cover ? productImageUrl(cover.objectKey) : null;
  const coverSize = coverUrl ? await probeImageSize(coverUrl) : null;
  const priceLabel = `${(resolveUnitPriceMinor(product) / 100).toLocaleString("fr-MA", {
    maximumFractionDigits: 2,
  })} MAD`;
  // What a Moroccan buyer types into Google: the product, its price in dirhams,
  // delivery, and cash on delivery. French, because that is the language of the
  // storefront and of the catalogue.
  const description = productMetaDescription(
    [
      `${product.name} à ${priceLabel}.`,
      productDescriptionFr(product.slug, product.description) ?? "",
      "Livraison partout au Maroc, paiement à la livraison.",
    ]
      .filter(Boolean)
      .join(" "),
    `${product.name} chez Sallatix. Livraison partout au Maroc, paiement à la livraison.`,
    150,
  );
  const url = absoluteUrl(`/products/${product.slug}`);

  // The product's own first photo, at its real pixel size, so WhatsApp and the
  // other unfurlers lay the card out before downloading it.
  const images = coverUrl
    ? [
        {
          url: coverUrl,
          alt: cover?.altText ?? product.name,
          ...(coverSize ? { width: coverSize.width, height: coverSize.height } : {}),
        },
      ]
    : undefined;

  return {
    title: `${product.name} – ${priceLabel}`,
    description,
    alternates: {
      canonical: url,
      languages: {
        "fr-MA": url,
        "ar-MA": absoluteUrl(`/ar/products/${product.slug}`),
        "x-default": url,
      },
    },
    // Thin until it has a description or a real spec table: indexable the moment it does.
    robots: { index: isIndexable(product.slug, product.description), follow: true },
    openGraph: {
      type: "website",
      siteName: "Sallatix",
      title: product.name,
      description,
      url,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: product.name,
      description,
      images: coverUrl ? [coverUrl] : undefined,
    },
  };
}

export default async function ProductDetailPage({
  locale = "fr",
  params,
}: {
  locale?: Locale;
  params: Promise<{ slug: string }>;
}) {
  const t = getT(locale);
  const CONDITION_LABEL: Record<string, string> = {
    NEW: t.card.conditionNew,
    USED: t.card.conditionUsed,
    REFURBISHED: t.card.conditionRefurbished,
  };
  const { slug } = await params;
  const result = await getProduct(slug);

  if (!result.ok) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-brand-950">{t.product.unavailableTitle}</h1>
        <p className="mt-2 text-body text-sand-700">
          {t.product.unavailableBody}
        </p>
        <Link href="/products" className="mt-4 inline-block text-body font-medium text-brand-700">
          {t.product.backToProducts}
        </Link>
      </main>
    );
  }

  if (!result.data) {
    const archived = await getArchivedProductBySlug(slug);
    if (!archived.ok || !archived.data) notFound();
    const gone = archived.data;
    // The archived page is still a page in one language: its heading, its image
    // alt text and its structured data name the product the way the buyer's
    // language names it, not the way the seller typed it.
    const goneName = localizedProductName(locale, gone);
    const alternatives = await listRelatedProducts(
      gone.category?.slug ?? null,
      gone.slug,
      4,
    );
    const photo = gone.images[0];
    const goneStructuredData = [
      // The Product node stays, with the offer marked OutOfStock: Google reads
      // that as "exists, not buyable", which is exactly what this is.
      productJsonLd({
        name: goneName,
        slug: gone.slug,
        description: gone.description,
        brand: gone.brand,
        priceMinor: gone.priceMinor,
        currency: gone.currency,
        condition: gone.condition,
        available: 0,
        images: photo ? [productImageUrl(photo.objectKey)] : [],
        sku: gone.id,
        categoryName: gone.category?.name ?? null,
        categorySlug: gone.category?.slug ?? null,
        reviews: [],
      }),
    ];

    return (
      <main className="mx-auto max-w-[1320px] px-4 py-8 md:px-6 md:py-12 lg:px-10">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(goneStructuredData) }}
        />
        <div className="grid gap-8 md:grid-cols-12">
          {photo ? (
            <div className="md:col-span-5">
              <div className="relative aspect-square overflow-hidden rounded-lg bg-white">
                <Image
                  src={productImageUrl(photo.objectKey)}
                  alt={photo.altText ?? goneName}
                  fill
                  sizes="(max-width: 767px) 100vw, 40vw"
                  className="object-cover opacity-80 grayscale"
                />
              </div>
            </div>
          ) : null}
          <div className={photo ? "md:col-span-7" : "md:col-span-12"}>
            <p className="text-meta font-semibold uppercase tracking-[0.14em] text-clay-600">
              {t.product.goneTitle}
            </p>
            <h1 className="mt-2 font-display text-title font-semibold tracking-tight text-ink">
              {goneName}
            </h1>
            <p className="mt-3 max-w-[60ch] text-body text-sand-700">{t.product.goneBody}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {gone.category ? (
                <Link
                  href={`/categories/${gone.category.slug}`}
                  className="inline-flex h-11 items-center rounded-sm bg-ink px-5 text-body font-semibold text-white transition-colors duration-150 hover:bg-brand-800"
                >
                  {t.product.goneCategory}
                </Link>
              ) : null}
              <Link
                href="/products"
                className="inline-flex h-11 items-center rounded-sm border border-sand-300 px-5 text-body font-medium text-ink transition-colors duration-150 hover:bg-sand-100"
              >
                {t.nav.products}
              </Link>
            </div>
          </div>
        </div>

        {alternatives.ok && alternatives.data.length > 0 ? (
          <section className="mt-12">
            <h2 className="font-display text-title font-semibold tracking-tight text-ink">
              {t.product.goneAlternatives}
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
              {alternatives.data.map((item) => (
                <ProductTile key={item.id} product={item} locale={locale} sizes="(max-width: 639px) 46vw, 23vw" />
              ))}
            </div>
          </section>
        ) : null}
      </main>
    );
  }

  const product = result.data;

  const displayName = localizedProductName(locale, product);
  // The Arabic description when the product has one, the French one otherwise:
  // an Arabic page with a French paragraph is worse than a short Arabic text.
  const description =
    locale === "ar"
      ? (productDescriptionAr(product.slug) ?? productDescriptionFr(product.slug, product.description))
      : productDescriptionFr(product.slug, product.description);

  const [related, categories] = await Promise.all([
    listRelatedProducts(product.category?.slug ?? null, product.slug, 4),
    listActiveCategories(),
  ]);
  // The other rayons, as crawlable links: a product page is where a crawler
  // decides what else this shop is about, and the breadcrumb alone only names
  // one category.
  const otherCategories = (categories.ok ? categories.data : [])
    .filter((c) => c.slug !== product.category?.slug)
    .slice(0, 10);

  // What can actually be bought right now. Reservations count against stock, so
  // a unit held by an unpaid order is not offered to the next buyer.
  const available = product.inventory.reduce(
    (total, row) => total + Math.max(0, row.onHand - row.reserved),
    0,
  );
  const soldOut = available === 0;

  const imageUrls = product.images.map((img) => productImageUrl(img.objectKey));
  const structuredData = [
    productJsonLd({
      name: displayName,
      slug: product.slug,
      // The page's own copy, in the page's own language: the Arabic page used
      // to hand Google a French paragraph here while its title and meta were
      // Arabic. Same fallback as the visible description above.
      description,
      brand: product.brand,
      priceMinor: resolveUnitPriceMinor(product),
      currency: product.currency,
      condition: product.condition,
      available,
      images: imageUrls,
      sku: product.id,
      categoryName: product.category ? categoryName(locale, product.category) : null,
      categorySlug: product.category?.slug ?? null,
      reviews: product.reviews.map((r) => ({ rating: r.rating })),
    }),
    breadcrumbJsonLd([
      { name: "Accueil", path: "/" },
      { name: "Produits", path: "/products" },
      ...(product.category
        ? [{ name: categoryName(locale, product.category), path: `/categories/${product.category.slug}` }]
        : []),
      { name: displayName, path: `/products/${product.slug}` },
    ]),
  ];

  return (
    <main className="mx-auto max-w-[1320px] px-4 py-8 md:px-6 md:py-10 lg:px-10">
      <TrackView product={product.slug} category={product.category?.slug ?? null} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      <nav className="text-meta text-sand-600" aria-label="Fil d'Ariane">
        <Link href="/products" className="transition-colors duration-150 hover:text-ink">
          {t.nav.products}
        </Link>
        {product.category ? (
          <>
            {" / "}
            <Link
              href={`/categories/${product.category.slug}`}
              className="transition-colors duration-150 hover:text-ink"
            >
              {product.category ? categoryName(locale, product.category) : "—"}
            </Link>
          </>
        ) : null}
        {" / "}
        <span className="text-ink">{displayName}</span>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-12">
        {/* Gallery */}
        <div className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <div className="overflow-hidden rounded-lg bg-surface p-2 md:p-3">
            <ProductGallery images={product.images} name={displayName} />
          </div>
        </div>

        {/* Info */}
        {/* min-w-0: a grid item will not shrink below its content, which at 200% text
            pushed the whole column wider than the phone. */}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-xs bg-brand-50 px-2 py-1 text-meta font-semibold uppercase tracking-[0.1em] text-brand-700">
              {CONDITION_LABEL[product.condition] ?? product.condition}
            </span>
            {product.brand ? (
              <span className="text-meta text-sand-600">
                {t.product.brand} : {product.brand}
              </span>
            ) : null}
          </div>

          <h1 className="mt-3 text-balance font-display text-title font-semibold tracking-tight text-ink">
            {displayName}
          </h1>

          {product.reviews.length > 0 ? (
            <div className="mt-3 flex items-center gap-2 text-meta text-sand-600">
              <StarRating
                value={
                  product.reviews.reduce((s, r) => s + r.rating, 0) /
                  product.reviews.length
                }
                locale={locale}
              />
              <span>
                {(
                  product.reviews.reduce((s, r) => s + r.rating, 0) /
                  product.reviews.length
                ).toFixed(1)}{" "}
                · {t.product.reviewCount(product.reviews.length)}
              </span>
            </div>
          ) : null}

          <p className="mt-5 flex flex-wrap items-baseline gap-x-3 font-display text-title font-semibold tracking-tight text-clay-600">
            {formatMoney(resolveUnitPriceMinor(product), product.currency, locale)}
            {hasActiveSale(product) ? (
              <span className="tnum text-body font-normal text-sand-500 line-through">
                {formatMoney(product.priceMinor, product.currency, locale)}
              </span>
            ) : null}
          </p>

          <p className="mt-3 text-meta">
            {soldOut ? (
              <span className="font-medium text-red-600">{t.product.soldOut}</span>
            ) : available <= 5 ? (
              <span className="font-medium text-clay-600">
                {t.product.onlyLeft(available)}
              </span>
            ) : (
              <span className="font-medium text-brand-700">{t.product.inStock}</span>
            )}
          </p>

          <div className="mt-6 space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              {soldOut ? (
                <span className="inline-flex h-12 items-center justify-center rounded-sm bg-sand-100 px-6 text-body font-semibold text-sand-600">
                  {t.product.soldOut}
                </span>
              ) : (
                <Link
                  href={`/checkout/${product.slug}`}
                  className="inline-flex h-12 items-center justify-center rounded-sm bg-clay-600 px-6 text-body font-semibold text-white shadow-card transition-[background-color,transform] duration-150 ease-out-quad hover:bg-clay-700 active:translate-y-px"
                >
                  {t.product.buyNow}
                </Link>
              )}
            </div>
            <AddToCartForm
              productId={product.id}
              variants={product.variants}
              currency={product.currency}
              available={available}
            />
            {/* The same question, asked where the buyer already is: the message
                carries the product and its price, so the shop knows what it is
                about before the customer types anything. */}
            <a
              href={whatsappLink(
                t.whatsapp.message(
                  displayName,
                  formatMoney(resolveUnitPriceMinor(product), product.currency, locale),
                ),
              )}
              {...WHATSAPP_LINK_ATTRS}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-sm border border-sand-300 px-6 text-body font-semibold text-ink transition-colors duration-150 hover:border-brand-600 hover:text-brand-700"
            >
              <IconWhatsapp className="h-5 w-5 text-brand-700" />
              {t.whatsapp.productCta}
            </a>
            <p className="text-meta text-sand-600">
              {t.product.codNote}
            </p>
          </div>

          <dl className="mt-6 space-y-2.5 border-t border-sand-200 pt-4 text-body">
            <div className="flex gap-2">
              <dt className="w-32 shrink-0 text-sand-600">{t.product.category}</dt>
              <dd className="text-ink">{product.category ? categoryName(locale, product.category) : "—"}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-32 shrink-0 text-sand-600">{t.product.delivery}</dt>
              <dd className="text-ink">
                {deliveryDisplayLabel(locale)}
                {" · "}
                <Link
                  href="/delivery"
                  className="font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-600"
                >
                  {t.product.deliveryAndReturns}
                </Link>
              </dd>
            </div>
            {product.weightGrams != null ? (
              <div className="flex gap-2">
                <dt className="w-32 shrink-0 text-sand-600">{t.product.weight}</dt>
                <dd className="text-ink">{product.weightGrams} g</dd>
              </div>
            ) : null}
            {product.lengthCm != null ||
            product.widthCm != null ||
            product.heightCm != null ? (
              <div className="flex gap-2">
                <dt className="w-32 shrink-0 text-sand-600">{t.product.dimensions}</dt>
                <dd className="text-ink">
                  {[product.lengthCm, product.widthCm, product.heightCm]
                    .filter((v) => v != null)
                    .join(" × ")}{" "}
                  cm
                </dd>
              </div>
            ) : null}
          </dl>
        </div>
      </div>

      <ProductSpecs slug={product.slug} locale={locale} />

      {/* Description */}
      {description ? (
        <section className="mt-12 max-w-[68ch] md:mt-16">
          <h2 className="font-display text-title font-semibold tracking-tight text-ink">
            {t.product.description}
          </h2>
          <p className="mt-3 whitespace-pre-line text-body text-sand-700">
            {description}
          </p>
        </section>
      ) : null}

      {/* No reviews block. The catalogue has no reviews yet, and an empty
          "Avis" panel with a star form on every product page reads as a shop
          nobody has ever bought from. ReviewForm and the review data path stay
          in the codebase; the section comes back the day there is something to
          show. */}

      {/* Related products */}
      {related.ok && related.data.length > 0 ? (
        <section className="mt-12 border-t border-sand-200 pt-8">
          <h2 className="font-display text-title font-semibold tracking-tight text-ink">
            {t.product.related}
          </h2>
          <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 md:gap-x-5 lg:grid-cols-4">
            {related.data.map((p) => (
              <ProductTile
                key={p.id}
                product={p}
                locale={locale}
                sizes="(max-width: 767px) 46vw, 23vw"
              />
            ))}
          </div>
        </section>
      ) : null}
      {otherCategories.length > 0 ? (
        <section className="mt-12 border-t border-sand-200 pt-8">
          <h2 className="font-display text-title font-semibold tracking-tight text-ink">
            {t.categories.others}
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {otherCategories.map((category) => (
              <li key={category.id}>
                <Link
                  href={`/categories/${category.slug}`}
                  className="inline-block rounded-sm border border-sand-300 px-3 py-2 text-body text-ink transition-colors duration-150 hover:bg-sand-100"
                >
                  {categoryName(locale, category)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <RecentlyViewed locale={locale} exclude={product.slug} />
    </main>
  );
}
