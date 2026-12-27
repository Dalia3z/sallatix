import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { getT } from "@/lib/i18n";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/authorize";
import { getSellerMerchant } from "@/lib/auth/seller";
import { logoutAction } from "@/lib/auth/auth-actions";

export default async function AccountLayout({ children }: { children: ReactNode }) {
  const t = getT();
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const merchant = await getSellerMerchant(ctx.userId);

  return (
    <div className="min-h-screen">
      <header className="border-b border-sand-200 bg-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 md:px-6">
          <Link href="/account/orders" className="flex items-center gap-2.5">
            <Logo className="h-7 w-auto" />
            <span className="text-meta font-semibold uppercase tracking-[0.12em] text-sand-600">
              {t.account.title}
            </span>
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              className="inline-flex h-9 items-center rounded-sm border border-sand-300 px-3 text-meta font-medium text-ink transition-colors duration-150 hover:border-brand-600 hover:text-brand-700"
            >
              {t.account.signOut}
            </button>
          </form>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-6 overflow-x-auto border-t border-sand-200 px-4 md:px-6">
          <Link
            href="/account/orders"
            className="border-b-2 border-clay-600 py-3 text-body font-medium text-ink"
          >
            {t.account.myOrders}
          </Link>
          {merchant ? (
            <Link
              href="/dashboard"
              className="border-b-2 border-transparent py-3 text-body text-sand-700 transition-colors duration-150 hover:text-ink"
            >
              {t.account.sellerDashboard}
            </Link>
          ) : null}
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8 md:px-6 md:py-10">{children}</main>
    </div>
  );
}
