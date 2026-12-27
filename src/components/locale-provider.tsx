"use client";

import { createContext, useContext } from "react";
import { dictionaries, type Dictionary, type Locale } from "@/lib/i18n";

/**
 * The language of the page the visitor is on, for client components.
 *
 * A server component is handed its locale by the route; a client component
 * cannot be, so the layout that owns the language provides it here. The value
 * never changes inside a page (switching language navigates to the other tree),
 * which is why it is a plain value and not state.
 */
const LocaleContext = createContext<Locale>("fr");

export function LocaleProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useLocale(): Locale {
  return useContext(LocaleContext);
}

/** The dictionary of the page's language. */
export function useT(): Dictionary {
  return dictionaries[useContext(LocaleContext)];
}
