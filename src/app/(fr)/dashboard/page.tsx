import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/authorize";
import { getSellerMerchant } from "@/lib/auth/seller";
import { prisma } from "@/lib/db";
import { getSellerStats, listSellerOrders } from "@/lib/commerce/order-queries";
import { getSellerLowStock } from "@/lib/catalog/queries";
import { STORE_BRAND_NAME } from "@/lib/store/brand";
import { findClaimableStore } from "@/lib/store/claimable-store";
import { ClaimStorePanel } from "./_components/claim-store-panel";
import { formatMinorUnits } from "@/lib/domain/money";
import { StatCard } from "@/components/stat-card";
import { autoTone, StatusBadge } from "@/app/(fr)/admin/_components/ui";

export default async function DashboardPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const merchant = await getSellerMerchant(ctx.userId);
  if (!merchant) {
    // A store whose owner is a leftover test account cannot be reached by
    // anyone. Offer the signed-in person the chance to link it, rather than
    // sending them to an application form that would create a second store.
    const claimable = await findClaimableStore();
    if (!claimable) redirect("/dashboard/onboarding");
    return (
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-brand-950">Overview</h1>
        <div className="mt-4">
          <ClaimStorePanel store={claimable} defaultName={STORE_BRAND_NAME} />
        </div>
      </div>
    );
  }

  if (merchant.status === "PENDING_REVIEW") {
    return (
      <StatusCard
        emoji="⏳"
        title="Your application is under review"
        description="We received your store application and are reviewing your documents. You'll be able to start selling once it is approved."
      />
    );
  }
  if (merchant.status === "REJECTED") {
    return (
      <StatusCard
        emoji="❌"
        title="Application rejected"
        description="Unfortunately your application was not approved. Please contact support for more details."
      />
    );
  }
  if (merchant.status === "DRAFT") {
    return (
      <StatusCard
        emoji="📝"
        title="Complete your application"
        description="Your store application is incomplete. Please finish submitting your details."
        href="/dashboard/onboarding"
      />
    );
  }

  const profile = await prisma.merchant.findUnique({
    where: { id: merchant.id },
    select: { logoImageUrl: true },
  });

  const [stats, orders, lowStock] = await Promise.all([
    getSellerStats(merchant.id),
    listSellerOrders(merchant.id),
    getSellerLowStock(merchant.id),
  ]);
  const s = stats.ok ? stats.data : null;
  const recentOrders = orders.ok ? orders.data.slice(0, 5) : [];
  const lowStockProducts = lowStock.ok ? lowStock.data : [];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-950">Overview</h1>
          <p className="mt-1 text-sm text-brand-900/70">
            Monitor your store{" "}
            <span className="font-medium text-brand-900">{merchant.name}</span>.
          </p>
        </div>
        <Link
          href="/dashboard/products/new"
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          + New product
        </Link>
      </div>

      {profile && !profile.logoImageUrl ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent-400/40 bg-accent-400/10 p-4">
          <p className="text-sm text-brand-900/80">
            Complete your store profile — add a logo, description and location to
            build buyer trust.
          </p>
          <Link
            href="/dashboard/store"
            className="text-sm font-medium text-brand-600 hover:text-brand-700"
          >
            Complete store setup →
          </Link>
        </div>
      ) : null}

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Products" value={s ? String(s.products) : "—"} />
        <StatCard label="Orders" value={s ? String(s.orders) : "—"} />
        <StatCard label="Pending" value={s ? String(s.pending) : "—"} hint="Awaiting confirmation" />
        <StatCard
          label="Revenue"
          value={s ? formatMinorUnits(s.revenueMinor, "MAD") : "—"}
          hint="Delivered orders"
        />
      </div>

      {s && s.products === 0 ? (
        <div className="mt-6 rounded-2xl border border-brand-200 bg-brand-50 p-5">
          <h2 className="font-semibold text-brand-950">Get your first sale</h2>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-brand-900/80">
            <li>
              Add your first product —{" "}
              <Link href="/dashboard/products/new" className="font-medium text-brand-600 hover:text-brand-700">
                create a product
              </Link>
              .
            </li>
            <li>Your product is reviewed by moderation before going live.</li>
            <li>Once approved, buyers can find it and place orders.</li>
          </ol>
        </div>
      ) : null}

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {/* Recent orders */}
        <section className="rounded-2xl border border-brand-100 bg-surface p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-brand-950">Recent orders</h2>
            <Link
              href="/dashboard/orders"
              className="text-xs font-medium text-brand-600 hover:text-brand-700"
            >
              View all →
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="mt-4 text-sm text-brand-900/60">
              No orders yet. Share your products to start selling.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-brand-100">
              {recentOrders.map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <Link
                      href={`/dashboard/orders/${o.id}`}
                      className="font-medium text-brand-950 hover:text-brand-700"
                    >
                      {o.reference}
                    </Link>
                    <p className="truncate text-xs text-brand-900/60">
                      {o.items.map((i) => `${i.quantity}× ${i.nameSnapshot}`).join(", ")}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold text-brand-950">
                      {formatMinorUnits(o.totalMinor, o.currency)}
                    </p>
                    <StatusBadge label={o.status} tone={autoTone(o.status)} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Low stock */}
        <section className="rounded-2xl border border-brand-100 bg-surface p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-brand-950">Low stock</h2>
            <Link
              href="/dashboard/products"
              className="text-xs font-medium text-brand-600 hover:text-brand-700"
            >
              Manage →
            </Link>
          </div>
          {lowStockProducts.length === 0 ? (
            <p className="mt-4 text-sm text-brand-900/60">
              All products are well stocked. 🎉
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-brand-100">
              {lowStockProducts.map((p) => {
                const lowest = Math.min(...p.inventory.map((i) => i.onHand));
                return (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                    <p className="min-w-0 truncate text-sm font-medium text-brand-950">
                      {p.name}
                    </p>
                    <span className="shrink-0 rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-600">
                      {lowest} left
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function StatusCard({
  emoji,
  title,
  description,
  href,
}: {
  emoji: string;
  title: string;
  description: string;
  href?: string;
}) {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-brand-100 bg-surface p-8 text-center shadow-sm">
      <div className="text-4xl">{emoji}</div>
      <h1 className="mt-4 text-xl font-bold text-brand-950">{title}</h1>
      <p className="mt-2 text-sm text-brand-900/70">{description}</p>
      {href ? (
        <Link
          href={href}
          className="mt-5 inline-block rounded-lg bg-brand-600 px-5 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          Continue
        </Link>
      ) : null}
    </div>
  );
}
