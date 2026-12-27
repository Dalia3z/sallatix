import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductDetailPage from "@/app/(fr)/products/[slug]/page";
import { getPublicProductBySlug } from "@/lib/catalog/queries";
import { resolveUnitPriceMinor } from "@/lib/catalog/price";
import { formatMinorUnits } from "@/lib/domain/money";
import { productNameAr } from "@/lib/i18n/catalog-ar";

export const revalidate = 300;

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
  if (!result.data) notFound();

  const product = result.data;
  const name = productNameAr(product);
  const price = formatMinorUnits(
    resolveUnitPriceMinor(product),
    product.currency,
    "ar-MA",
  );
  const description = `${name} بـ ${price}. التوصيل إلى جميع أنحاء المغرب، والدفع عند التسليم.`;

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
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      siteName: "Sallatix",
      locale: "ar_MA",
      title: name,
      description,
      url: `/ar/products/${product.slug}`,
    },
  };
}

export default function ArabicProduct({ params }: { params: Promise<{ slug: string }> }) {
  return <ProductDetailPage locale="ar" params={params} />;
}
