"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/logo";
import { logoutAction } from "@/lib/auth/auth-actions";
import { isAdminRole } from "@/lib/auth/permissions";

export interface HeaderUser {
  role: string;
  isSeller: boolean;
  name: string | null;
}

/**
 * Public storefront header. Hidden on the admin/dashboard/account/livreur
 * areas, which render their own shells/navigation. Auth-aware: shows account
 * links + sign out when signed in.
 */
export function SiteHeader({
  cartCount = 0,
  user = null,
}: {
  cartCount?: number;
  user?: HeaderUser | null;
}) {
  const pathname = usePathname();
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/account") ||
    pathname.startsWith("/livreur")
  ) {
    return null;
  }

  return (
    <header className="sticky top-0 z-40 border-b border-brand-100 bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4">
        <Link href="/" className="shrink-0" aria-label="Sallatix home">
          <Logo className="h-8 w-auto" />
        </Link>

        <form action="/products" method="get" className="flex flex-1 justify-center">
          <input
            name="q"
            type="search"
            placeholder="Search products…"
            className="w-full max-w-md rounded-lg border border-brand-200 bg-surface px-3 py-2 text-sm text-brand-950 outline-none transition-colors focus:border-brand-500"
          />
        </form>

        <nav className="flex shrink-0 items-center gap-1.5">
          <Link
            href="/cart"
            aria-label={`Cart, ${cartCount} items`}
            className="relative rounded-lg p-2 text-brand-900 hover:bg-brand-50"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
              aria-hidden
            >
              <circle cx="9" cy="21" r="1" />
              <circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
            </svg>
            {cartCount > 0 ? (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            ) : null}
          </Link>

          {user ? (
            <>
              <span className="hidden max-w-32 truncate px-2 text-sm font-medium text-brand-900/70 sm:inline">
                Hi, {user.name ?? "there"}
              </span>
              <Link
                href="/account/orders"
                className="rounded-lg px-3 py-2 text-sm font-medium text-brand-900 hover:bg-brand-50"
              >
                Orders
              </Link>
              {user.role === "CARRIER_OPERATOR" ? (
                <Link
                  href="/livreur"
                  className="rounded-lg px-3 py-2 text-sm font-medium text-brand-900 hover:bg-brand-50"
                >
                  Deliveries
                </Link>
              ) : null}
              {user.isSeller ? (
                <Link
                  href="/dashboard"
                  className="rounded-lg px-3 py-2 text-sm font-medium text-brand-900 hover:bg-brand-50"
                >
                  Seller
                </Link>
              ) : null}
              {isAdminRole(user.role) ? (
                <Link
                  href="/admin"
                  className="rounded-lg px-3 py-2 text-sm font-medium text-brand-900 hover:bg-brand-50"
                >
                  Admin
                </Link>
              ) : null}
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="rounded-lg border border-brand-200 px-3 py-2 text-sm font-medium text-brand-900 hover:bg-brand-50"
                >
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-3 py-2 text-sm font-medium text-brand-900 hover:bg-brand-50"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
              >
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

