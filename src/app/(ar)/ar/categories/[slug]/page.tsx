import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryView } from "@/app/(fr)/categories/[slug]/page";
import { getActiveCategoryBySlug, listActiveCategories, listPublicProducts } from "@/lib/catalog/queries";
import { categoryNameAr } from "@/lib/i18n/catalog-ar";
import { siteSocial } from "@/lib/seo/social";
import { probeImageSize, productImageUrl } from "@/lib/seo/product-seo";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await getActiveCategoryBySlug(slug);
  if (!result.ok) {
    return { title: "قسم غير متوفر", robots: { index: false, follow: true } };
  }
  if (!result.data) notFound();

  const category = result.data;
  const name = categoryNameAr(category);
  const title = `${name} في المغرب: الشراء عبر الإنترنت`;
  const description =
    category.productCount > 0
      ? `${category.productCount} منتجات ${name} بأسعار بالدرهم في Sallatix. التوصيل إلى جميع أنحاء المغرب، والدفع عند التسليم.`
      : `${name} في Sallatix: التوصيل إلى جميع أنحاء المغرب، والدفع عند التسليم.`;

  // The category's own first product photo, so a shared link shows what is
  // actually in the rayon rather than the shop's hero.
  const firstPage = await listPublicProducts(1, 1, { categorySlug: category.slug });
  const cover = firstPage.ok ? firstPage.data.items[0]?.images[0] ?? null : null;
  const coverUrl = cover ? productImageUrl(cover.objectKey) : null;
  const coverSize = coverUrl ? await probeImageSize(coverUrl) : null;
  const cardImages = coverUrl
    ? [
        {
          url: coverUrl,
          alt: cover?.altText ?? category.name,
          ...(coverSize ? { width: coverSize.width, height: coverSize.height } : {}),
        },
      ]
    : siteSocial().images;

  return {
    title,
    description,
    alternates: {
      canonical: `/ar/categories/${category.slug}`,
      languages: {
        "fr-MA": `/categories/${category.slug}`,
        "ar-MA": `/ar/categories/${category.slug}`,
        "x-default": `/categories/${category.slug}`,
      },
    },
    openGraph: {
      type: "website",
      siteName: "Sallatix",
      locale: "ar_MA",
      title,
      description,
      url: `/ar/categories/${category.slug}`,
    images: cardImages,
  },
  twitter: siteSocial().twitter,
  };
}

/** Every Arabic category is rendered at build time, like the French ones. */
export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const result = await listActiveCategories();
  return result.ok ? result.data.map((category) => ({ slug: category.slug })) : [];
}

export default async function ArabicCategory({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <CategoryView locale="ar" slug={slug} page={1} />;
}
