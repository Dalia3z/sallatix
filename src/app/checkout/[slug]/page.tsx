import Link from "next/link";
import { notFound } from "next/navigation";
import { resolveUnitPriceMinor } from "@/lib/catalog/price";
import { getPublicProductBySlug } from "@/lib/catalog/queries";
import { formatMinorUnits } from "@/lib/domain/money";
import { CheckoutForm } from "./checkout-form";

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const result = await getPublicProductBySlug(slug);

  if (!result.ok) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-brand-950">Checkout unavailable</h1>
        <p className="mt-2 text-sm text-brand-900/70">Please try again later.</p>
        <Link href="/products" className="mt-4 inline-block text-sm font-medium text-brand-600">
          Back to products
        </Link>
      </main>
    );
  }

  const product = result.data;
  if (!product) notFound();

  return (
    <main className="mx-auto max-w-xl px-4 py-10">
      <h1 className="text-2xl font-bold tracking-tight text-brand-950">Checkout</h1>
      <div className="mt-4 rounded-xl border border-brand-100 bg-surface p-5 shadow-sm">
        <p className="font-semibold text-brand-950">{product.name}</p>
        <p className="mt-1 text-sm text-brand-900/60">Sold by {product.merchant.name}</p>
        <p className="mt-3 text-lg font-semibold text-brand-700">
          {formatMinorUnits(resolveUnitPriceMinor(product), product.currency)}
        </p>
      </div>

      <CheckoutForm
        productId={product.id}
        currency={product.currency}
        checkoutPath={`/checkout/${product.slug}`}
      />
    </main>
  );
}
