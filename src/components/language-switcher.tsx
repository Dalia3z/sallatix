"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { LOCALE_COOKIE, localeFromPathname, localePath } from "@/lib/i18n";

/**
 * FR / AR, at the top of the header.
 *
 * Two links, not a menu: the other language is one click away and the address
 * of the current page is kept. The choice is remembered in a cookie, which the
 * middleware reads to send a returning Arabic reader to /ar when they open the
 * bare home page.
 *
 * These two are plain anchors, on purpose, for two reasons. The locale-aware
 * link wrapper adds the current page's prefix to whatever href it is given, so a
 * target that is already `/ar/...` came back as the French page and the switch
 * did nothing. And Next's client router keeps the redirect it once got for `/`,
 * so a client-side navigation to the French home replayed the old "go to /ar"
 * redirect and the page stayed Arabic. A real navigation asks the server again,
 * with the cookie the click has just written, and lands on the right language.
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
      <a
        href={`${localePath("fr", pathname)}${search}`}
        hrefLang="fr-MA"
        lang="fr"
        onClick={() => remember("fr")}
        aria-current={current === "fr" ? "page" : undefined}
        className={`${base} ${current === "fr" ? active : idle}`}
      >
        FR
      </a>
      <a
        href={`${localePath("ar", pathname)}${search}`}
        hrefLang="ar-MA"
        lang="ar"
        onClick={() => remember("ar")}
        aria-current={current === "ar" ? "page" : undefined}
        className={`${base} ${current === "ar" ? active : idle}`}
      >
        AR
      </a>
    </div>
  );
}
