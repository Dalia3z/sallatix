import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { logoutAction } from "@/lib/auth/auth-actions";
import type { SellerMerchant } from "@/lib/auth/seller";

/**
 * Seller shell (server component). Distinct from the buyer area and from /admin.
 */
export function SellerShell({
  merchant,
  children,
}: {
  merchant: SellerMerchant | null;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-brand-100 bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div>
            <Link href="/dashboard" className="flex items-center gap-2">
              <Logo className="h-8 w-auto" />
              <span className="text-lg font-bold text-brand-500">Seller</span>
            </Link>
            {merchant ? (
              <p className="text-xs text-brand-900/60">{merchant.name}</p>
            ) : null}
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              className="rounded-lg border border-brand-200 px-3 py-1.5 text-sm text-brand-900 hover:bg-brand-50"
            >
              Sign out
            </button>
          </form>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2">
          <Link href="/dashboard" className="rounded-lg px-3 py-2 text-sm text-brand-900/80 hover:bg-brand-50">
            Overview
          </Link>
          {merchant ? (
            merchant.status === "ACTIVE" ? (
              <>
                <Link href="/dashboard/orders" className="rounded-lg px-3 py-2 text-sm text-brand-900/80 hover:bg-brand-50">
                  Orders
                </Link>
                <Link href="/dashboard/products" className="rounded-lg px-3 py-2 text-sm text-brand-900/80 hover:bg-brand-50">
                  Products
                </Link>
                <Link href="/dashboard/earnings" className="rounded-lg px-3 py-2 text-sm text-brand-900/80 hover:bg-brand-50">
                  Earnings
                </Link>
                <Link href="/dashboard/products/new" className="rounded-lg px-3 py-2 text-sm text-brand-900/80 hover:bg-brand-50">
                  New product
                </Link>
                <Link href="/dashboard/store" className="rounded-lg px-3 py-2 text-sm text-brand-900/80 hover:bg-brand-50">
                  Store settings
                </Link>
              </>
            ) : (
              <Link href="/dashboard/onboarding" className="rounded-lg px-3 py-2 text-sm text-brand-900/80 hover:bg-brand-50">
                Application
              </Link>
            )
          ) : (
            <Link href="/dashboard/onboarding" className="rounded-lg px-3 py-2 text-sm text-brand-900/80 hover:bg-brand-50">
              Set up store
            </Link>
          )}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
