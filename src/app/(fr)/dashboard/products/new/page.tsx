import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/authorize";
import { getSellerMerchant } from "@/lib/auth/seller";
import { listActiveCategories } from "@/lib/catalog/queries";
import { ProductForm } from "./product-form";

export default async function NewProductPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const merchant = await getSellerMerchant(ctx.userId);
  if (!merchant) redirect("/dashboard/onboarding");

  const categories = await listActiveCategories();

  return (
    <div className="mx-auto w-full max-w-xl">
      <h1 className="text-2xl font-bold tracking-tight text-brand-950">New product</h1>
      <p className="mt-1 text-sm text-brand-900/70">
        New products enter the moderation queue before appearing publicly.
      </p>
      <ProductForm categories={categories.ok ? categories.data : []} />
    </div>
  );
}
