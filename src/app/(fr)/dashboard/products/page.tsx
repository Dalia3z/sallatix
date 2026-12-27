import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/authorize";
import { getSellerMerchant } from "@/lib/auth/seller";
import { listSellerProducts } from "@/lib/catalog/queries";
import { formatMinorUnits } from "@/lib/domain/money";
import {
  autoTone,
  EmptyState,
  formatDateTime,
  StatusBadge,
} from "@/app/(fr)/admin/_components/ui";
import { ArchiveProductButton } from "./archive-form";
import { StockForm } from "./stock-form";

export default async function SellerProductsPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const merchant = await getSellerMerchant(ctx.userId);
  if (!merchant) redirect("/dashboard/onboarding");

  const result = await listSellerProducts(merchant.id);

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-brand-950">Products</h1>
        <Link
          href="/dashboard/products/new"
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          New product
        </Link>
      </div>

      <div className="mt-6">
        {!result.ok ? (
          <EmptyState message="Could not load products (data source unavailable)." />
        ) : result.data.length === 0 ? (
          <EmptyState message="You have no products yet. Create your first product to get started." />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-brand-100 bg-surface">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-brand-100 text-start text-brand-900/60">
                  <th className="px-4 py-2 text-start font-medium">Name</th>
                  <th className="px-4 py-2 text-start font-medium">Price</th>
                  <th className="px-4 py-2 text-start font-medium">Status</th>
                  <th className="px-4 py-2 text-start font-medium">Moderation</th>
                  <th className="px-4 py-2 text-start font-medium">Stock (on hand)</th>
                  <th className="px-4 py-2 text-start font-medium">Created</th>
                  <th className="px-4 py-2 text-start font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((p) => {
                  const onHand = p.inventory[0]?.onHand ?? 0;
                  return (
                    <tr key={p.id} className="border-b border-brand-50">
                      <td className="px-4 py-2 align-top font-medium text-brand-950">{p.name}</td>
                      <td className="px-4 py-2 align-top text-brand-950">
                        {formatMinorUnits(p.priceMinor, p.currency)}
                      </td>
                      <td className="px-4 py-2 align-top">
                        <StatusBadge label={p.status} tone={autoTone(p.status)} />
                      </td>
                      <td className="px-4 py-2 align-top">
                        <StatusBadge label={p.moderationStatus} tone={autoTone(p.moderationStatus)} />
                      </td>
                      <td className="px-4 py-2 align-top">
                        <StockForm productId={p.id} current={onHand} />
                      </td>
                      <td className="px-4 py-2 align-top text-brand-900/70">
                        {formatDateTime(p.createdAt)}
                      </td>
                      <td className="px-4 py-2 align-top">
                        <div className="flex flex-col gap-1">
                          <Link
                            href={`/dashboard/products/${p.id}/edit`}
                            className="text-xs font-medium text-brand-600 hover:underline"
                          >
                            Edit
                          </Link>
                          {p.status === "ARCHIVED" ? (
                            <span className="text-xs text-brand-900/50">Archived</span>
                          ) : (
                            <ArchiveProductButton productId={p.id} />
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

