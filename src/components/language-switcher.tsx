"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import NextLink from "next/link";
import { LOCALE_COOKIE, localeFromPathname, localePath } from "@/lib/i18n";

/**
 * FR / AR, at the top of the header.
 *
 * Two links, not a menu: the other language is one click away and the address
 * of the current page is kept. The choice is remembered in a cookie, which the
 * middleware reads to send a returning Arabic reader to /ar when they open the
 * bare home page.
 *
 * These two links are the one place in the storefront that must NOT go through
 * the locale-aware link wrapper: that wrapper adds the current page's prefix to
 * whatever href it is given, so a target that is already `/ar/...` came back as
 * the French page and the switch appeared to do nothing. The hrefs here are
 * absolute for the language they point at, so they are plain links.
 *
 * The query string is read in the browser rather than with useSearchParams,
 * because reading search params in a client component inside the layout would
 * make every page dynamic and cost the catalogue its edge cache.
 */
export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const pathname = usePathname() || "/";
  const current = localeFromPathname(pathname);
  const [search, setSearch] = useState("");

  useEffect(() => {
    setSearch(window.location.search);
  }, [pathname]);

  const remember = (locale: "fr" | "ar") => {
    document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
  };

  const base =
    "inline-flex h-7 items-center justify-center rounded-full px-2 text-[11px] font-semibold leading-none transition-colors duration-150";
  const active = "bg-brand-600 text-white";
  const idle = "text-sand-700 hover:text-ink";

  return (
    <div
      className={`inline-flex shrink-0 items-center gap-0.5 rounded-full border border-sand-300 p-0.5 ${className}`}
      role="group"
      aria-label="Langue / اللغة"
    >
      <NextLink
        href={`${localePath("fr", pathname)}${search}`}
        hrefLang="fr-MA"
        lang="fr"
        onClick={() => remember("fr")}
        aria-current={current === "fr" ? "page" : undefined}
        className={`${base} ${current === "fr" ? active : idle}`}
      >
        FR
      </NextLink>
      <NextLink
        href={`${localePath("ar", pathname)}${search}`}
        hrefLang="ar-MA"
        lang="ar"
        onClick={() => remember("ar")}
        aria-current={current === "ar" ? "page" : undefined}
        className={`${base} ${current === "ar" ? active : idle}`}
      >
        AR
      </NextLink>
    </div>
  );
}
