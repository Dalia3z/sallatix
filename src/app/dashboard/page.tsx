import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/authorize";
import { getSellerMerchant } from "@/lib/auth/seller";

export default async function DashboardPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const merchant = await getSellerMerchant(ctx.userId);
  if (!merchant) redirect("/dashboard/onboarding");

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-brand-950">Overview</h1>
      <p className="mt-1 text-sm text-brand-900/70">
        Manage your store <span className="font-medium text-brand-900">{merchant.name}</span>.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Link
          href="/dashboard/products/new"
          className="rounded-xl border border-brand-100 bg-surface p-5 shadow-sm transition-colors hover:border-brand-300"
        >
          <p className="font-semibold text-brand-950">Create a product</p>
          <p className="mt-1 text-sm text-brand-900/70">
            Add a product to your catalog. New products enter the moderation queue.
          </p>
        </Link>
        <Link
          href="/dashboard/products"
          className="rounded-xl border border-brand-100 bg-surface p-5 shadow-sm transition-colors hover:border-brand-300"
        >
          <p className="font-semibold text-brand-950">Your products</p>
          <p className="mt-1 text-sm text-brand-900/70">
            View and manage the products you have listed.
          </p>
        </Link>
      </div>
    </div>
  );
}
