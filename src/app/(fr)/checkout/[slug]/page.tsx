import { Link } from "@/components/locale-link";
import { notFound } from "next/navigation";
import { resolveUnitPriceMinor } from "@/lib/catalog/price";
import { getPublicProductBySlug } from "@/lib/catalog/queries";
import { CheckoutForm } from "./checkout-form";
import { getT, type Locale } from "@/lib/i18n";
import { localizedProductName } from "@/lib/i18n/catalog-ar";

export default async function CheckoutPage({
  locale = "fr",
  params,
}: {
  locale?: Locale;
  params: Promise<{ slug: string }>;
}) {
  const t = getT(locale);
  const { slug } = await params;
  const result = await getPublicProductBySlug(slug);

  if (!result.ok) {
    return (
      <main className="mx-auto max-w-[460px] px-4 py-16 text-center">
        <h1 className="font-display text-title font-semibold tracking-tight text-ink">
          {t.checkout.unavailableTitle}
        </h1>
        <p className="mt-2 text-body text-sand-700">{t.checkout.unavailableBody}</p>
        <Link
          href="/products"
          className="mt-6 inline-flex h-11 items-center rounded-sm border border-sand-300 px-5 text-body font-medium text-ink transition-colors duration-150 hover:border-brand-600 hover:text-brand-700"
        >
          {t.cart.continueShopping}
        </Link>
      </main>
    );
  }

  const product = result.data;
  if (!product) notFound();

  return (
    <main className="mx-auto max-w-[680px] px-4 py-8 md:py-12">
      <h1 className="border-b border-sand-200 pb-4 font-display text-title font-semibold tracking-tight text-ink">
        {t.checkout.title}
      </h1>
      <div className="mt-4 rounded-md border border-sand-200 bg-surface p-5">
        <p className="text-meta font-semibold uppercase tracking-[0.12em] text-sand-600">
          {t.checkout.product}
        </p>
        <p className="mt-1 text-body font-medium text-ink">{localizedProductName(locale, product)}</p>
      </div>

      <CheckoutForm
        productId={product.id}
        currency={product.currency}
        checkoutPath={`/checkout/${product.slug}`}
        basePriceMinor={resolveUnitPriceMinor(product)}
        variants={product.variants.map((v) => ({
          id: v.id,
          name: v.name,
          priceMinor: v.priceMinor,
        }))}
      />
    </main>
  );
}
