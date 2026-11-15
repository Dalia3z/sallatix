"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/logo";

/**
 * Public storefront header. Hidden on the admin/dashboard/account areas, which
 * render their own shells/navigation.
 */
export function SiteHeader() {
  const pathname = usePathname();
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/account")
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

        <nav className="flex shrink-0 items-center gap-2">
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
        </nav>
      </div>
    </header>
  );
}
