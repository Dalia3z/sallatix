"use client";

import { Link } from "@/components/locale-link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { IconWhatsapp, IconBag, IconClose, IconMenu, IconSearch } from "@/components/icons";
import { whatsappLink, WHATSAPP_LINK_ATTRS } from "@/lib/commerce/whatsapp";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Logo } from "@/components/logo";
import { SearchAutocomplete } from "@/components/search-autocomplete";
import { logoutAction } from "@/lib/auth/auth-actions";
import { isAdminRole } from "@/lib/auth/permissions";
import { useT } from "@/components/locale-provider";
import { SubmitButton } from "@/components/submit-button";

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
}: {
  cartCount?: number;
  user?: HeaderUser | null;
  categories?: HeaderCategory[];
}) {
  const t = useT();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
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
    <header className="sticky top-0 z-40 border-b border-sand-200 bg-surface">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:gap-4">
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label={menuOpen ? t.nav.closeMenu : t.nav.menu}
          aria-expanded={menuOpen}
          className="rounded-sm p-2.5 text-ink transition-colors duration-150 hover:bg-sand-100 md:hidden"
        >
          {menuOpen ? <IconClose className="h-5 w-5" /> : <IconMenu className="h-5 w-5" />}
        </button>

        <Link href="/" className="shrink-0" aria-label={`${t.brand.name} – ${t.nav.home}`}>
          <Logo className="h-8 w-auto" />
        </Link>

        {/* One field for every breakpoint, in the header row itself. On a phone
            it is the only search: the separate full-width row under the logo is
            gone, because it pushed the hero down and read as the photo being
            hidden. min-w-0 lets it truncate instead of shoving the cart off the
            row. */}
        {/* Inline from sm up. Below that the row has no room for a field: at
            360px it collapsed to a box wide enough for "Re", which reads as a
            broken control. On a phone the search is a button that opens a
            full-width field in its own row under the header. */}
        <SearchAutocomplete
          className="hidden min-w-0 flex-1 sm:flex sm:justify-center"
          placeholder={t.header.searchShort}
          inputClassName="h-10 w-full min-w-0 rounded-sm border border-sand-300 bg-surface px-3 text-body text-ink outline-none transition-colors duration-150 placeholder:text-sand-500 focus:border-brand-600 sm:max-w-md"
        />

        <nav aria-label={t.nav.accountActions} className="ms-auto flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSearchOpen((open) => !open)}
            aria-label={t.header.searchAria}
            aria-expanded={searchOpen}
            className="rounded-sm p-2.5 text-ink transition-colors duration-150 hover:bg-sand-100 sm:hidden"
          >
            {searchOpen ? <IconClose className="h-5 w-5" /> : <IconSearch className="h-5 w-5" />}
          </button>
          <LanguageSwitcher />
          <a
            href={whatsappLink(t.whatsapp.shopMessage)}
            {...WHATSAPP_LINK_ATTRS}
            aria-label={t.whatsapp.aria}
            title={t.whatsapp.aria}
            /* Hidden on a phone: the floating WhatsApp button is already on
               every page, and the row needs the space for search. */
            className="hidden rounded-sm p-2.5 text-ink transition-colors duration-150 hover:bg-sand-100 sm:inline-flex"
          >
            <IconWhatsapp className="h-5 w-5" />
          </a>

          <Link
            href="/cart"
            aria-label={t.header.cartAria(cartCount)}
            className="relative rounded-sm p-2.5 text-ink transition-colors duration-150 hover:bg-sand-100"
          >
            <IconBag className="h-5 w-5" />
            {cartCount > 0 ? (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-clay-600 px-1 text-meta font-semibold tabular-nums text-white">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            ) : null}
          </Link>

          <div className="hidden items-center gap-1.5 md:flex">
            {user ? (
              <>
                <span className="hidden max-w-32 truncate px-2 text-body font-medium text-sand-600 lg:inline">
                  {t.header.hello(user.name ?? "")}
                </span>
                {accountLinks.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    className="rounded-sm px-3 py-2 text-body font-medium text-ink transition-colors duration-150 hover:bg-sand-100"
                  >
                    {l.label}
                  </Link>
                ))}
                <form action={logoutAction}>
                  <SubmitButton className="inline-flex items-center gap-2 rounded-sm border border-sand-300 px-3 py-2 text-body font-medium text-ink transition-colors duration-150 hover:bg-sand-100 disabled:opacity-60">
                    {t.header.signOut}
                  </SubmitButton>
                </form>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-sm px-3 py-2 text-body font-medium text-ink transition-colors duration-150 hover:bg-sand-100"
                >
                  {t.header.signIn}
                </Link>
                <Link
                  href="/register"
                  className="rounded-sm bg-brand-600 px-4 py-2 text-body font-medium text-white transition-colors duration-150 hover:bg-brand-700"
                >
                  {t.header.register}
                </Link>
              </>
            )}
          </div>
        </nav>
      </div>

      {searchOpen ? (
        <div className="border-t border-sand-200 px-4 py-2 sm:hidden">
          <SearchAutocomplete
            inline
            className="w-full"
            placeholder={t.header.searchPlaceholder}
            inputClassName="h-10 w-full rounded-sm border border-sand-300 bg-surface px-3 text-body text-ink outline-none transition-colors duration-150 placeholder:text-sand-500 focus:border-brand-600"
            onNavigate={() => setSearchOpen(false)}
          />
        </div>
      ) : null}

      {/* Category row: the departments the catalogue actually has. */}
      {categories.length > 0 ? (
        <div className="hidden border-t border-sand-200 md:block">
          <nav
            aria-label={t.nav.categories}
            className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {categories.map((c) => (
              <Link
                key={c.slug}
                href={`/categories/${c.slug}`}
                className="whitespace-nowrap px-3 py-2.5 text-body font-medium text-sand-700 transition-colors duration-150 hover:text-brand-700"
              >
                {c.name}
              </Link>
            ))}
            <Link
              href="/products"
              className="whitespace-nowrap px-3 py-2.5 text-body font-medium text-brand-700 transition-colors duration-150 hover:text-brand-800"
            >
              {t.nav.products}
            </Link>
            <Link
              href="/categories"
              className="ml-auto whitespace-nowrap px-3 py-2.5 text-body text-sand-600 transition-colors duration-150 hover:text-ink"
            >
              {t.nav.allCategories}
            </Link>
          </nav>
        </div>
      ) : null}

      {menuOpen ? (
        <div className="border-t border-sand-200 bg-surface md:hidden">
          <div className="space-y-1 px-4 py-3">
            {/* No search field here: the header already carries one on a phone
                (its own row under the logo), and a second one inside the drawer
                was the same box twice. */}
            {categories.map((c) => (
              <Link
                key={c.slug}
                href={`/categories/${c.slug}`}
                onClick={() => setMenuOpen(false)}
                className="block rounded-sm px-3 py-2.5 text-body font-medium text-ink transition-colors duration-150 hover:bg-sand-100"
              >
                {c.name}
              </Link>
            ))}
            <Link
              href="/products"
              onClick={() => setMenuOpen(false)}
              className="block rounded-sm px-3 py-2.5 text-body font-medium text-ink transition-colors duration-150 hover:bg-sand-100"
            >
              {t.nav.products}
            </Link>
            <Link
              href="/cart"
              onClick={() => setMenuOpen(false)}
              className="block rounded-sm px-3 py-2.5 text-body font-medium text-ink transition-colors duration-150 hover:bg-sand-100"
            >
              {t.header.cart} ({cartCount})
            </Link>
            {user ? (
              <>
                <p className="px-3 pt-1 text-meta font-semibold uppercase tracking-[0.12em] text-sand-600">
                  {t.header.hello(user.name ?? "")}
                </p>
                {accountLinks.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-sm px-3 py-2.5 text-body font-medium text-ink transition-colors duration-150 hover:bg-sand-100"
                  >
                    {l.label}
                  </Link>
                ))}
                <form action={logoutAction}>
                  <SubmitButton className="flex w-full items-center gap-2 rounded-sm px-3 py-2.5 text-left text-body font-medium text-ink transition-colors duration-150 hover:bg-sand-100 disabled:opacity-60">
                    {t.header.signOut}
                  </SubmitButton>
                </form>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-sm px-3 py-2.5 text-body font-medium text-ink transition-colors duration-150 hover:bg-sand-100"
                >
                  {t.header.signIn}
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-sm bg-brand-600 px-3 py-2.5 text-body font-medium text-white transition-colors duration-150 hover:bg-brand-700"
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
