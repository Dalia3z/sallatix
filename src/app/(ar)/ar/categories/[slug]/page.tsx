import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryView } from "@/app/(fr)/categories/[slug]/page";
import { getActiveCategoryBySlug, listActiveCategories, listPublicProducts } from "@/lib/catalog/queries";
import { categoryNameAr } from "@/lib/i18n/catalog-ar";
import { siteSocial } from "@/lib/seo/social";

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
    // The same 1200x630 JPEG as the home: a category card shared into WhatsApp
    // must not arrive as a WebP or as a portrait product shot.
    images: siteSocial().images,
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
