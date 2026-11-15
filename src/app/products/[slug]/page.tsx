import { cache } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToCartForm } from "@/components/add-to-cart-form";
import { getPublicProductBySlug } from "@/lib/catalog/queries";
import { formatMinorUnits } from "@/lib/domain/money";

const getProduct = cache((slug: string) => getPublicProductBySlug(slug));

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await getProduct(slug);
  if (result.ok && result.data) return { title: result.data.name };
  return { title: "Product" };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const result = await getProduct(slug);

  if (!result.ok) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-brand-950">Product unavailable</h1>
        <p className="mt-2 text-sm text-brand-900/70">
          We could not load this product. Please try again later.
        </p>
        <Link href="/products" className="mt-4 inline-block text-sm font-medium text-brand-600">
          Back to products
        </Link>
      </main>
    );
  }

  const product = result.data;
  if (!product) notFound();

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <nav className="text-sm text-brand-900/60">
        <Link href="/products" className="hover:text-brand-900">
          Products
        </Link>
        {" / "}
        <span className="text-brand-900">{product.name}</span>
      </nav>

      <div className="mt-6 rounded-xl border border-brand-100 bg-surface p-6 shadow-sm">
        {product.images[0]?.objectKey ? (
          <div className="relative mb-6 aspect-square w-full overflow-hidden rounded-lg bg-brand-50">
            <Image
              src={product.images[0].objectKey}
              alt={product.images[0].altText ?? product.name}
              fill
              sizes="(max-width: 768px) 100vw, 600px"
              priority
              className="object-cover"
            />
          </div>
        ) : null}

        <h1 className="text-2xl font-bold tracking-tight text-brand-950">{product.name}</h1>
        <p className="mt-1 text-sm text-brand-900/60">
          {product.brand ? `Brand: ${product.brand}` : "No brand specified"}
        </p>

        <p className="mt-4 text-3xl font-semibold text-brand-700">
          {formatMinorUnits(
            product.salePriceMinor && product.salePriceMinor < product.priceMinor
              ? product.salePriceMinor
              : product.priceMinor,
            product.currency,
          )}
          {product.salePriceMinor && product.salePriceMinor < product.priceMinor ? (
            <span className="ml-2 text-base font-normal text-brand-900/50 line-through">
              {formatMinorUnits(product.priceMinor, product.currency)}
            </span>
          ) : null}
        </p>

        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={`/checkout/${product.slug}`}
              className="inline-block rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-700"
            >
              Buy now
            </Link>
          </div>
          <AddToCartForm productId={product.id} variants={product.variants} />
          <p className="text-xs text-brand-900/60">
            Cash on delivery. Availability is checked when you place the order.
          </p>
        </div>

        {product.description ? (
          <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-brand-900/90">
            {product.description}
          </p>
        ) : (
          <p className="mt-4 text-sm text-brand-900/50">No description provided.</p>
        )}

        <dl className="mt-6 space-y-2 border-t border-brand-100 pt-4 text-sm">
          <div className="flex gap-2">
            <dt className="w-32 text-brand-900/60">Condition</dt>
            <dd className="text-brand-950">{product.condition}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="w-32 text-brand-900/60">Category</dt>
            <dd className="text-brand-950">{product.category?.name ?? "—"}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="w-32 text-brand-900/60">Seller</dt>
            <dd className="text-brand-950">{product.merchant.name}</dd>
          </div>
        </dl>
      </div>
    </main>
  );
}
