import type { Metadata } from "next";
import {
  CategoryView,
  parsePageNumber,
} from "@/app/(fr)/categories/[slug]/page";
import { getActiveCategoryBySlug } from "@/lib/catalog/queries";
import { categoryNameAr } from "@/lib/i18n/catalog-ar";
import { notFound } from "next/navigation";
import { siteSocial } from "@/lib/seo/social";

/** The Arabic mirror of a category's later pages. */
export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; page: string }>;
}): Promise<Metadata> {
  const { slug, page } = await params;
  const n = parsePageNumber(page);
  const result = await getActiveCategoryBySlug(slug);
  if (!result.ok) {
    return { title: "قسم غير متوفر", robots: { index: false, follow: true } };
  }
  if (!result.data) notFound();

  const category = result.data;
  const name = categoryNameAr(category);
  const title = `${name} في المغرب: الشراء عبر الإنترنت (صفحة ${n})`;
  const description =
    category.productCount > 0
      ? `${category.productCount} منتجات ${name} بأسعار بالدرهم في Sallatix. التوصيل إلى جميع أنحاء المغرب، والدفع عند التسليم.`
      : `${name} في Sallatix: التوصيل إلى جميع أنحاء المغرب، والدفع عند التسليم.`;

  return {
    title,
    description,
    alternates: {
      canonical: `/ar/categories/${category.slug}/page/${n}`,
      languages: {
        "fr-MA": `/categories/${category.slug}/page/${n}`,
        "ar-MA": `/ar/categories/${category.slug}/page/${n}`,
        "x-default": `/categories/${category.slug}/page/${n}`,
      },
    },
    openGraph: {
      type: "website",
      siteName: "Sallatix",
      locale: "ar_MA",
      title,
      description,
      url: `/ar/categories/${category.slug}/page/${n}`,
    images: siteSocial().images,
  },
  twitter: siteSocial().twitter,
  };
}

export default async function ArabicCategoryPageRoute({
  params,
}: {
  params: Promise<{ slug: string; page: string }>;
}) {
  const { slug, page } = await params;
  return <CategoryView locale="ar" slug={slug} page={parsePageNumber(page)} />;
}
