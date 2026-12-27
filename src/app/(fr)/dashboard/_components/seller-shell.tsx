import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { logoutAction } from "@/lib/auth/auth-actions";
import type { SellerMerchant } from "@/lib/auth/seller";

/**
 * Seller shell (server component). Distinct from the buyer area and from /admin.
 *
 * A tool, not a shopfront: one hairline under the bar, one row of text links,
 * the shop's own type scale, and nothing decorative between the seller and the
 * page they came for.
 */
const navLink =
  "inline-flex h-10 shrink-0 items-center rounded-sm px-3 text-body text-sand-700 transition-colors duration-150 hover:bg-sand-100 hover:text-ink";

export function SellerShell({
  merchant,
  children,
}: {
  merchant: SellerMerchant | null;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-surface">
      <header className="border-b border-sand-200 bg-surface">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-4 py-3 md:px-6">
          <div className="flex min-w-0 items-baseline gap-3">
            <Link href="/dashboard" className="flex items-center gap-2">
              <Logo className="h-7 w-auto" />
            </Link>
            <span className="text-meta font-semibold uppercase tracking-[0.12em] text-sand-600">
              Vendeur
            </span>
            {merchant ? (
              <span className="truncate text-meta text-sand-600">{merchant.name}</span>
            ) : null}
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              className="inline-flex h-10 items-center rounded-sm border border-sand-300 px-4 text-body font-medium text-ink transition-colors duration-150 hover:border-brand-600 hover:text-brand-700"
            >
              Se déconnecter
            </button>
          </form>
        </div>
        <nav className="mx-auto flex max-w-[1320px] gap-1 overflow-x-auto px-4 md:px-6">
          <Link href="/dashboard" className={navLink}>
            Vue d'ensemble
          </Link>
          {merchant ? (
            merchant.status === "ACTIVE" ? (
              <>
                <Link href="/dashboard/orders" className={navLink}>
                  Commandes
                </Link>
                <Link href="/dashboard/products" className={navLink}>
                  Produits
                </Link>
                <Link href="/dashboard/earnings" className={navLink}>
                  Revenus
                </Link>
                <Link href="/dashboard/products/new" className={navLink}>
                  Nouveau produit
                </Link>
                <Link href="/dashboard/store" className={navLink}>
                  Boutique
                </Link>
              </>
            ) : (
              <Link href="/dashboard/onboarding" className={navLink}>
                Ma demande
              </Link>
            )
          ) : (
            <Link href="/dashboard/onboarding" className={navLink}>
              Ouvrir ma boutique
            </Link>
          )}
        </nav>
      </header>
      <main className="mx-auto max-w-[1320px] px-4 py-8 md:px-6">{children}</main>
    </div>
  );
}
