import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductDetailPage from "@/app/(fr)/products/[slug]/page";
import { getArchivedProductBySlug, getPublicProductBySlug } from "@/lib/catalog/queries";
import { resolveUnitPriceMinor } from "@/lib/catalog/price";
import { formatMinorUnits } from "@/lib/domain/money";
import { productDescriptionAr, productNameAr } from "@/lib/i18n/catalog-ar";
import { probeImageSize, productImageUrl, productMetaDescription } from "@/lib/seo/product-seo";
import { isArabicIndexable } from "@/lib/seo/indexability";

export const revalidate = 300;

/**
 * The Arabic catalogue is prerendered page by page, exactly like the French one.
 *
 * Without this the whole /ar tree was rendered on demand, so the first Arabic
 * visitor to any product paid for its render, around a second on a cold
 * function, against a third of a second for a page that was built ahead of
 * time. The same slug list as the French route: one catalogue, two languages.
 */
export { generateStaticParams } from "@/app/(fr)/products/[slug]/page";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await getPublicProductBySlug(slug);
  if (!result.ok) {
    return { title: "منتج غير متوفر", robots: { index: false, follow: true } };
  }
  if (!result.data) {
    // Same rule as the French page: an archived product keeps its URL, with a
    // page that says so, and asks not to be indexed.
    const archived = await getArchivedProductBySlug(slug);
    if (!archived.ok || !archived.data) notFound();
    // An archived product keeps its Arabic name on its Arabic page: the record
    // holds the French name, the catalogue holds the Arabic one.
    return {
      title: `${productNameAr(archived.data)} – لم يبق متوفراً`,
      description:
        "هذا المنتج لم يبق ضمن كاتالوغ Sallatix. شاهد منتجات نفس القسم، مع التوصيل إلى جميع أنحاء المغرب والدفع عند التسليم.",
      robots: { index: false, follow: true },
      alternates: {
        canonical: `/ar/products/${slug}`,
        languages: {
          "fr-MA": `/products/${slug}`,
          "ar-MA": `/ar/products/${slug}`,
          "x-default": `/products/${slug}`,
        },
      },
    };
  }

  const product = result.data;
  const name = productNameAr(product);
  const price = formatMinorUnits(
    resolveUnitPriceMinor(product),
    product.currency,
    "ar-MA",
  );
  // The same 150-character rule as the French page: the Arabic description when
  // the product has one, then the promise a buyer is searching for, cut at a
  // word boundary with no ellipsis of our own.
  const description = productMetaDescription(
    [
      `${name} بـ ${price}.`,
      productDescriptionAr(product.slug) ?? "",
      "التوصيل إلى جميع أنحاء المغرب، والدفع عند التسليم.",
    ]
      .filter(Boolean)
      .join(" "),
    `${name} في Sallatix. التوصيل إلى جميع أنحاء المغرب، والدفع عند التسليم.`,
    150,
  );

  const cover = product.images[0] ?? null;
  const coverUrl = cover ? productImageUrl(cover.objectKey) : null;
  const coverSize = coverUrl ? await probeImageSize(coverUrl) : null;
  const images = coverUrl
    ? [
        {
          url: coverUrl,
          // The page's own language: the stored alt text is French.
          alt: name,
          ...(coverSize ? { width: coverSize.width, height: coverSize.height } : {}),
        },
      ]
    : undefined;

  return {
    title: `${name} – ${price}`,
    description,
    alternates: {
      canonical: `/ar/products/${product.slug}`,
      languages: {
        "fr-MA": `/products/${product.slug}`,
        "ar-MA": `/ar/products/${product.slug}`,
        "x-default": `/products/${product.slug}`,
      },
    },
    // Same rule as the French page, plus one for this language: a thin page waits
    // for its description, and an Arabic page waits for its own Arabic copy
    // rather than being indexed as a second copy of the French text.
    robots: { index: isArabicIndexable(product.slug, product.description), follow: true },
    openGraph: {
      type: "website",
      siteName: "Sallatix",
      locale: "ar_MA",
      title: name,
      description,
      url: `/ar/products/${product.slug}`,
      // The product's own first photo, at its real pixel size: without this the
      // Arabic link unfurled as the shop logo, which is what a buyer saw when he
      // shared one in a group.
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: name,
      description,
      images: coverUrl ? [coverUrl] : undefined,
    },
  };
}

export default function ArabicProduct({ params }: { params: Promise<{ slug: string }> }) {
  return <ProductDetailPage locale="ar" params={params} />;
}
