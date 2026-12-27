import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/authorize";
import { getSellerMerchant } from "@/lib/auth/seller";
import { getSellerProduct, listActiveCategories } from "@/lib/catalog/queries";
import { autoTone, StatusBadge } from "@/app/(fr)/admin/_components/ui";
import { EditProductForm } from "./edit-product-form";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const merchant = await getSellerMerchant(ctx.userId);
  if (!merchant) redirect("/dashboard/onboarding");

  const [result, categoriesResult] = await Promise.all([
    getSellerProduct(merchant.id, id),
    listActiveCategories(),
  ]);

  if (!result.ok) {
    return (
      <div className="rounded-xl border border-brand-100 bg-surface p-6 text-center text-sm text-brand-900/70">
        Could not load this product. Please try again later.
      </div>
    );
  }

  const product = result.data;
  if (!product) notFound();

  const categories = categoriesResult.ok ? categoriesResult.data : [];

  return (
    <div>
      <nav className="text-sm text-brand-900/60">
        <Link href="/dashboard/products" className="hover:text-brand-900">
          Products
        </Link>
        {" / "}
        <span className="text-brand-900">{product.name}</span>
      </nav>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-brand-950">Edit product</h1>
        <StatusBadge label={product.status} tone={autoTone(product.status)} />
        <StatusBadge label={product.moderationStatus} tone={autoTone(product.moderationStatus)} />
      </div>
      <p className="mt-1 text-sm text-brand-900/70">
        <Link href={`/products/${product.slug}`} className="text-brand-600 hover:text-brand-700">
          View the public page
        </Link>
        . Stock is set from the products list.
      </p>

      <EditProductForm
        product={{
          id: product.id,
          name: product.name,
          description: product.description,
          brand: product.brand,
          sku: product.sku,
          herodropSku: product.herodropSku,
          priceMinor: product.priceMinor,
          salePriceMinor: product.salePriceMinor,
          deliveryFeeMinor: product.deliveryFeeMinor,
          currency: product.currency,
          condition: product.condition,
          status: product.status,
          moderationStatus: product.moderationStatus,
          categoryId: product.categoryId,
          weightGrams: product.weightGrams,
          lengthCm: product.lengthCm,
          widthCm: product.widthCm,
          heightCm: product.heightCm,
          images: product.images.map((img) => ({ id: img.id, objectKey: img.objectKey })),
        }}
        categories={categories}
      />
    </div>
  );
}
