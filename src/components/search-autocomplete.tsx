"use client";

import { Link } from "@/components/locale-link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IconArrowRight, IconBag, IconTag } from "@/components/icons";
import { formatMoney } from "@/lib/domain/money";
import { useLocale, useT } from "@/components/locale-provider";
import { categoryName, localizedProductName } from "@/lib/i18n/catalog-ar";
import { localePath } from "@/lib/i18n";
import { startNavigation } from "@/components/top-progress-bar";

interface ProductSuggestion {
  name: string;
  slug: string;
  priceMinor: number;
  currency: string;
  image: string | null;
}

interface CategorySuggestion {
  name: string;
  slug: string;
}

type Item =
  | { kind: "category"; name: string; href: string }
  | {
      kind: "product";
      name: string;
      href: string;
      image: string | null;
      meta: string;
    };

const DEBOUNCE_MS = 250;

export function SearchAutocomplete({
  className = "",
  inputClassName = "",
  placeholder,
  onNavigate,
  inline = false,
}: {
  className?: string;
  inputClassName?: string;
  placeholder?: string;
  onNavigate?: () => void;
  /**
   * Set when the field sits in its own row (the phone panel) instead of the
   * header row: the results then hang off the field itself, not off a fixed
   * offset that would cover it.
   */
  inline?: boolean;
}) {
  const t = useT();
  const locale = useLocale();
  // The default is read here, not in the parameter list: `t` does not exist
  // until the hook has run.
  const placeholderText = placeholder ?? t.header.searchPlaceholder;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState<ProductSuggestion[]>([]);
  const [categories, setCategories] = useState<CategorySuggestion[]>([]);
  const [highlight, setHighlight] = useState(-1);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // Debounced fetch.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        const data = (await res.json()) as {
          products?: ProductSuggestion[];
          categories?: CategorySuggestion[];
        };
        setProducts(data.products ?? []);
        setCategories(data.categories ?? []);
        setHighlight(-1);
        setOpen(true);
      } catch {
        setProducts([]);
        setCategories([]);
      } finally {
        setLoading(false);
      }
    }, DEBOUNCE_MS);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  // Close on outside click.
  useEffect(() => {
    function onDown(e: MouseEvent): void {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const items: Item[] = [
    ...categories.map((c) => ({
      kind: "category" as const,
      name: categoryName(locale, c),
      href: `/products?category=${c.slug}`,
    })),
    ...products.map((p) => ({
      kind: "product" as const,
      name: localizedProductName(locale, p),
      href: `/products/${p.slug}`,
      image: p.image,
      meta: formatMoney(p.priceMinor, p.currency, locale),
    })),
  ];

  function go(href: string): void {
    setOpen(false);
    setQuery("");
    onNavigate?.();
    startNavigation();
    router.push(localePath(locale, href));
  }

  function onKeyDown(e: React.KeyboardEvent): void {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => Math.min(h + 1, items.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === "Escape") {
      setOpen(false);
    } else if (e.key === "Enter") {
      if (highlight >= 0 && items[highlight]) {
        e.preventDefault();
        go(items[highlight].href);
      }
    }
  }

  const showDropdown = open && (loading || items.length > 0 || query.trim().length >= 2);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <form action="/products" method="get" role="search" className="w-full">
        <input
          type="search"
          name="q"
          value={query}
          onChange={(e) => {
            const v = e.target.value;
            setQuery(v);
            if (v.trim().length < 2) {
              setProducts([]);
              setCategories([]);
              setOpen(false);
            }
          }}
          onFocus={() => {
            if (query.trim().length >= 2 && items.length > 0) setOpen(true);
          }}
          onKeyDown={onKeyDown}
          placeholder={placeholderText}
          autoComplete="off"
          aria-label={t.header.searchAria}
          className={inputClassName}
          autoFocus={inline}
        />
      </form>

      {/* On a phone the panel is anchored to the search box, which sits between
          the logo and the cart: 174px of a 390px screen, enough for two lines of
          nine characters. Below sm it spans the header instead, under the 65px
          sticky header; from sm up it stays anchored to the input. */}
      {showDropdown ? (
        <div
          className={
            inline
              ? "absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-md border border-sand-200 bg-surface shadow-pop"
              : "fixed left-3 right-3 top-[69px] z-50 overflow-hidden rounded-md border border-sand-200 bg-surface shadow-pop sm:absolute sm:left-0 sm:right-0 sm:top-full sm:mt-2"
          }
        >
          {loading && items.length === 0 ? (
            <p className="px-4 py-3 text-body text-sand-600">{t.search.searching}</p>
          ) : items.length === 0 ? (
            <p className="px-4 py-3 text-body text-sand-600">
              {t.search.noResults(query.trim())}
            </p>
          ) : (
            <ul className="max-h-80 overflow-y-auto py-1">
              {items.map((item, i) => (
                <li key={`${item.kind}-${item.name}-${item.href}`}>
                  <Link
                    href={item.href}
                    onMouseEnter={() => setHighlight(i)}
                    onClick={() => {
                      setOpen(false);
                      setQuery("");
                      onNavigate?.();
                    }}
                    className={`flex items-center gap-3 px-3 py-2.5 text-body ${
                      i === highlight ? "bg-sand-100" : ""
                    }`}
                  >
                    {item.kind === "product" ? (
                      item.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.image}
                          alt=""
                          className="h-10 w-10 shrink-0 rounded-sm border border-sand-200 object-cover"
                        />
                      ) : (
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-sand-200 bg-sand-50 text-sand-600">
                          <IconBag className="h-4 w-4" />
                        </span>
                      )
                    ) : (
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-sand-200 bg-sand-50 text-sand-600">
                        <IconTag className="h-4 w-4" />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      {/* Two lines, not one: on a phone the panel is narrow and a
                          single clipped line turned every result into "Coque po…". */}
                      <span className="line-clamp-2 font-medium text-ink">{item.name}</span>
                      <span className="mt-0.5 block truncate text-meta text-sand-600">
                        {item.kind === "category" ? t.search.category : item.meta}
                      </span>
                    </span>
                    <IconArrowRight className="h-3.5 w-3.5 shrink-0 text-sand-500" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {query.trim().length >= 2 ? (
            <Link
              href={`/products?q=${encodeURIComponent(query.trim())}`}
              // Rendered per request: fetched on the click, never prefetched.
              prefetch={false}
              onClick={() => {
                setOpen(false);
                setQuery("");
                onNavigate?.();
              }}
              className="block border-t border-sand-200 px-3 py-2.5 text-meta font-medium text-brand-700 hover:bg-sand-50"
            >
              {t.search.seeAll(query.trim())}
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
