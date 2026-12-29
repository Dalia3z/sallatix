"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { LOCALE_COOKIE, localeFromPathname, localePath } from "@/lib/i18n";

/**
 * FR / AR, at the top of the header.
 *
 * Two choices, not a menu: the other language is one tap away and the address
 * of the current page is kept. The choice is remembered in a cookie, which the
 * middleware reads to send a returning Arabic reader to /ar when they open the
 * bare home page.
 *
 * These were plain anchors, for two reasons that both came from the client
 * router: the locale-aware link wrapper added the current prefix to a target
 * that already had one, and the router replayed an old "go to /ar" redirect for
 * the home page. Both were real, but the cure was a full document load on every
 * switch: on a weak connection the buyer waited for the whole shell again, which
 * is what he noticed.
 *
 * Now the target path is built from the current pathname (no double prefix, so
 * no wrapper needed) and the switch is a client navigation: the header, the
 * fonts and the JS stay where they are and only the page changes. The other
 * language of the page on screen is prefetched once the page has settled, so
 * the tap has something to paint instead of a spinner. The bare home page keeps
 * a real navigation: that is the one address the middleware rewrites by cookie,
 * and a prefetched redirect is exactly what used to go wrong there.
 */
export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const current = localeFromPathname(pathname);
  const [search, setSearch] = useState("");

  useEffect(() => {
    setSearch(window.location.search);
  }, [pathname]);

  const other = current === "ar" ? "fr" : "ar";
  const otherPath = localePath(other, pathname);
  const otherHref = `${otherPath}${search}`;
  // "/" and "/ar" are the two addresses the middleware redirects by cookie.
  const isHome = otherPath === "/" || otherPath === "/ar";

  // Prefetch the other language of this page once the page itself has settled,
  // so the extra payload never competes with what the visitor is reading.
  useEffect(() => {
    if (isHome) return;
    const id = setTimeout(() => router.prefetch(otherHref), 1200);
    return () => clearTimeout(id);
  }, [isHome, otherHref, router]);

  const remember = (locale: "fr" | "ar") => {
    document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
  };

  const base =
    "inline-flex h-7 items-center justify-center rounded-full px-2 text-[11px] font-semibold leading-none transition-colors duration-150";
  const active = "bg-brand-600 text-white";
  const idle = "text-sand-700 hover:text-ink";

  const languages = [
    { code: "fr" as const, label: "FR", lang: "fr-MA", name: "Français" },
    { code: "ar" as const, label: "AR", lang: "ar-MA", name: "العربية" },
  ];

  return (
    <div
      className={`inline-flex shrink-0 items-center gap-0.5 rounded-full border border-sand-300 p-0.5 ${className}`}
      role="group"
      aria-label="Langue / اللغة"
    >
      {languages.map((l) =>
        l.code === current ? (
          <span key={l.code} aria-current="page" className={`${base} ${active}`}>
            {l.label}
          </span>
        ) : isHome ? (
          <a
            key={l.code}
            href={otherHref}
            hrefLang={l.lang}
            lang={l.code}
            aria-label={l.name}
            onClick={() => remember(l.code)}
            className={`${base} ${idle}`}
          >
            {l.label}
          </a>
        ) : (
          <Link
            key={l.code}
            href={otherHref}
            prefetch={false}
            hrefLang={l.lang}
            lang={l.code}
            aria-label={l.name}
            onClick={() => remember(l.code)}
            className={`${base} ${idle}`}
          >
            {l.label}
          </Link>
        ),
      )}
    </div>
  );
}
