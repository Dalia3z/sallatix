import { headers } from "next/headers";
import { localeFromPathname, type Locale } from "@/lib/i18n";

/**
 * The language of the page a server action was called from.
 *
 * A server action has no route of its own: it runs on behalf of the page that
 * submitted the form. The referer names that page, so an Arabic checkout gets
 * Arabic error messages without every form having to carry a hidden field that
 * a client could set to anything.
 *
 * French is the answer when there is no referer, which is the honest default:
 * it is the store's own language.
 */
export async function requestLocale(): Promise<Locale> {
  const referer = (await headers()).get("referer");
  if (!referer) return "fr";
  try {
    return localeFromPathname(new URL(referer).pathname);
  } catch {
    return "fr";
  }
}
