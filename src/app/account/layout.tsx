import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { t } from "@/lib/i18n";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/authorize";
import { getSellerMerchant } from "@/lib/auth/seller";
import { logoutAction } from "@/lib/auth/auth-actions";

export default async function AccountLayout({ children }: { children: ReactNode }) {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const merchant = await getSellerMerchant(ctx.userId);

  return (
    <div className="min-h-screen">
      <header className="border-b border-brand-100 bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/account/orders" className="flex items-center gap-2">
            <Logo className="h-8 w-auto" />
            <span className="text-lg font-bold text-brand-500">{t.account.title}</span>
          </Link>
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
          <Link href="/account/orders" className="rounded-lg px-3 py-2 text-sm text-brand-900/80 hover:bg-brand-50">
            My orders
          </Link>
          {merchant ? (
            <Link href="/dashboard" className="rounded-lg px-3 py-2 text-sm text-brand-900/80 hover:bg-brand-50">
              Seller dashboard
            </Link>
          ) : null}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
