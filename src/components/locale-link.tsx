"use client";

import NextLink from "next/link";
import type { ComponentProps } from "react";
import { useLocale } from "@/components/locale-provider";
import { localePath } from "@/lib/i18n";

type LinkProps = Omit<ComponentProps<typeof NextLink>, "href"> & { href: string };

/**
 * A link that stays in the visitor's language.
 *
 * Every internal link goes through here, so a buyer reading the Arabic store
 * never falls back into the French one by clicking a product: the /ar prefix is
 * added once, here, instead of in three hundred hrefs.
 */
export function Link({ href, ...rest }: LinkProps) {
  const locale = useLocale();
  return <NextLink href={localePath(locale, href)} {...rest} />;
}
