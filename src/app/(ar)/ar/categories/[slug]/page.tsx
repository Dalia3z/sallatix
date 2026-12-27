import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CategoryPage from "@/app/(fr)/categories/[slug]/page";
import { getActiveCategoryBySlug } from "@/lib/catalog/queries";
import { categoryNameAr } from "@/lib/i18n/catalog-ar";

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
    },
  };
}

export default function ArabicCategory({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return <CategoryPage locale="ar" params={params} searchParams={searchParams} />;
}
