"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/logo";
import { SearchAutocomplete } from "@/components/search-autocomplete";
import { logoutAction } from "@/lib/auth/auth-actions";
import { isAdminRole } from "@/lib/auth/permissions";
import { t } from "@/lib/i18n";

export interface HeaderUser {
  role: string;
  isSeller: boolean;
  name: string | null;
}

export interface HeaderCategory {
  name: string;
  slug: string;
}

/**
 * Public storefront header.
 *
 * Three bands, the way the large Moroccan and international stores do it: a
 * thin strip with the delivery and payment promise (the two things a first-time
 * visitor needs before anything else), the search-and-account row, then the
 * category row. The category row is real catalogue data passed from the layout,
 * so the header never advertises a department the store does not have.
 *
 * Hidden on the admin/dashboard/account/livreur areas, which render their own
 * shells.
 */
export function SiteHeader({
  cartCount = 0,
  user = null,
  categories = [],
  phone = null,
}: {
  cartCount?: number;
  user?: HeaderUser | null;
  categories?: HeaderCategory[];
  phone?: string | null;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/account") ||
    pathname.startsWith("/livreur")
  ) {
    return null;
  }

  const accountLinks: { href: string; label: string }[] = [];
  if (user) {
    if (user.role === "CARRIER_OPERATOR") {
      accountLinks.push({ href: "/livreur", label: t.header.deliveries });
    }
    if (user.isSeller) accountLinks.push({ href: "/dashboard", label: t.header.seller });
    if (isAdminRole(user.role)) accountLinks.push({ href: "/admin", label: t.header.admin });
    accountLinks.push({ href: "/account/orders", label: t.header.orders });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-brand-100 bg-surface/95 backdrop-blur">
      {/* Promise strip */}
      <div className="bg-brand-950 text-white">
        <div className="mx-auto flex h-8 max-w-7xl items-center justify-between gap-3 px-4 text-[11px] sm:text-xs">
          <p className="flex items-center gap-2">
            <span>{t.announce.delivery}</span>
            <span aria-hidden className="text-white/30">·</span>
            <span className="font-medium text-accent-400">{t.announce.payment}</span>
          </p>
          {phone ? (
            <a
              href={`tel:${phone.replace(/\s+/g, "")}`}
              className="hidden shrink-0 hover:text-accent-400 sm:inline"
            >
              {phone}
            </a>
          ) : null}
        </div>
      </div>

      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:gap-4">
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label={menuOpen ? t.nav.closeMenu : t.nav.menu}
          aria-expanded={menuOpen}
          className="rounded-lg p-2 text-brand-900 hover:bg-brand-50 md:hidden"
        >
          {menuOpen ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden>
              <path d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden>
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          )}
        </button>

        <Link href="/" className="shrink-0" aria-label={`${t.brand.name} – ${t.nav.home}`}>
          <Logo className="h-8 w-auto" />
        </Link>

        <SearchAutocomplete
          className="hidden flex-1 justify-center sm:flex"
          inputClassName="w-full max-w-md rounded-lg border border-brand-200 bg-surface px-3 py-2 text-sm text-brand-950 outline-none transition-colors focus:border-brand-500"
        />

        <nav className="ml-auto flex shrink-0 items-center gap-1.5">
          <Link
            href="/cart"
            aria-label={t.header.cartAria(cartCount)}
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

          <div className="hidden items-center gap-1.5 md:flex">
            {user ? (
              <>
                <span className="hidden max-w-32 truncate px-2 text-sm font-medium text-brand-900/70 lg:inline">
                  {t.header.hello(user.name ?? "")}
                </span>
                {accountLinks.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    className="rounded-lg px-3 py-2 text-sm font-medium text-brand-900 hover:bg-brand-50"
                  >
                    {l.label}
                  </Link>
                ))}
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="rounded-lg border border-brand-200 px-3 py-2 text-sm font-medium text-brand-900 hover:bg-brand-50"
                  >
                    {t.header.signOut}
                  </button>
                </form>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-lg px-3 py-2 text-sm font-medium text-brand-900 hover:bg-brand-50"
                >
                  {t.header.signIn}
                </Link>
                <Link
                  href="/register"
                  className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
                >
                  {t.header.register}
                </Link>
              </>
            )}
          </div>
        </nav>
      </div>

      {/* Search was desktop-only, which left a phone with no way to search the
          catalogue at all. It gets its own row on small screens instead of being
          squeezed into the 64px header row. */}
      <div className="border-t border-brand-100 px-4 py-2 sm:hidden">
        <SearchAutocomplete
          inputClassName="w-full rounded-lg border border-brand-200 bg-surface px-3 py-2 text-sm text-brand-950 outline-none transition-colors focus:border-brand-500"
        />
      </div>

      {/* Category row: the departments the catalogue actually has. */}
      {categories.length > 0 ? (
        <div className="hidden border-t border-brand-100 md:block">
          <nav
            aria-label={t.nav.categories}
            className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {categories.map((c) => (
              <Link
                key={c.slug}
                href={`/categories/${c.slug}`}
                className="whitespace-nowrap px-3 py-2.5 text-sm font-medium text-brand-900/80 transition-colors hover:text-brand-700"
              >
                {c.name}
              </Link>
            ))}
            <Link
              href="/products"
              className="whitespace-nowrap px-3 py-2.5 text-sm font-medium text-brand-700 hover:text-brand-800"
            >
              {t.nav.products}
            </Link>
            <Link
              href="/categories"
              className="ml-auto whitespace-nowrap px-3 py-2.5 text-sm text-brand-900/60 hover:text-brand-900"
            >
              {t.nav.allCategories}
            </Link>
          </nav>
        </div>
      ) : null}

      {menuOpen ? (
        <div className="border-t border-brand-100 bg-surface md:hidden">
          <div className="space-y-1 px-4 py-3">
            <SearchAutocomplete
              className="pb-2"
              inputClassName="w-full rounded-lg border border-brand-200 bg-surface px-3 py-2 text-sm text-brand-950 outline-none transition-colors focus:border-brand-500"
              onNavigate={() => setMenuOpen(false)}
            />
            {categories.map((c) => (
              <Link
                key={c.slug}
                href={`/categories/${c.slug}`}
                onClick={() => setMenuOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm font-medium text-brand-900 hover:bg-brand-50"
              >
                {c.name}
              </Link>
            ))}
            <Link
              href="/products"
              onClick={() => setMenuOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-brand-900 hover:bg-brand-50"
            >
              {t.nav.products}
            </Link>
            <Link
              href="/cart"
              onClick={() => setMenuOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-brand-900 hover:bg-brand-50"
            >
              {t.header.cart} ({cartCount})
            </Link>
            {user ? (
              <>
                <p className="px-3 pt-1 text-xs font-semibold uppercase tracking-wide text-brand-900/50">
                  {t.header.hello(user.name ?? "")}
                </p>
                {accountLinks.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm font-medium text-brand-900 hover:bg-brand-50"
                  >
                    {l.label}
                  </Link>
                ))}
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-brand-900 hover:bg-brand-50"
                  >
                    {t.header.signOut}
                  </button>
                </form>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm font-medium text-brand-900 hover:bg-brand-50"
                >
                  {t.header.signIn}
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700"
                >
                  {t.header.register}
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
