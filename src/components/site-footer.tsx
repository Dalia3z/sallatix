import { Link } from "@/components/locale-link";
import { IconCash, IconPhone } from "@/components/icons";
import { Logo } from "@/components/logo";
import { getSellerIdentity } from "@/components/seller-identity";
import { getT, type Locale } from "@/lib/i18n";

/**
 * Storefront footer.
 *
 * Every line here is something the store can back up: the delivery and payment
 * terms it applies, the phone number the owner answers, the legal pages it
 * publishes. There is no newsletter field, because one that collects an address
 * and does nothing with it reads as a broken promise.
 *
 * Rebuilt in the stage-1 system, so it obeys the same rules as the homepage:
 * the words are left-aligned (a footer is a column of text, not a poster), the
 * column titles are small caps labels rather than another heading size, and the
 * links are body-sized ink that goes emerald on hover. The clay accent stays
 * where the tokens say it may - the price and the primary action - so the legal
 * line is ink with a small emerald glyph. The phone number is the one loud thing
 * in the block, because it is the one thing a buyer actually reaches for.
 *
 * On a phone: brand and service first, then Acheter and Aide side by side, then
 * Informations across the full width, then the legal line.
 */
export function SiteFooter({ locale = "fr" }: { locale?: Locale } = {}) {
  const t = getT(locale);
  const seller = getSellerIdentity();
  const year = new Date().getFullYear();

  const columns = [
    {
      title: t.footer.shopTitle,
      links: [
        { href: "/products", label: t.footer.allProducts },
        { href: "/categories", label: t.footer.categories },
        { href: "/products?sort=newest", label: t.footer.newArrivals },
        { href: "/cart", label: t.footer.cart },
      ],
    },
    {
      title: t.footer.helpTitle,
      links: [
        { href: "/delivery", label: t.footer.delivery },
        { href: "/returns", label: t.footer.returns },
        { href: "/order", label: t.footer.trackOrder },
        { href: "/contact", label: t.footer.contact },
      ],
    },
    {
      title: t.footer.legalTitle,
      links: [
        { href: "/terms", label: t.footer.terms },
        { href: "/privacy", label: t.footer.privacy },
        { href: "/login", label: t.footer.signIn },
        { href: "/register", label: t.footer.register },
      ],
    },
  ];

  const labelClass =
    "text-meta font-semibold uppercase tracking-[0.12em] text-sand-600";

  return (
    <footer className="border-t border-sand-200 bg-sand-50">
      <div className="mx-auto max-w-[1320px] px-4 py-12 md:px-6 md:py-16 lg:px-10">
        <div className="grid gap-10 md:grid-cols-12 md:gap-8">
          {/* The shop itself, and the one number a buyer can call. */}
          <div className="md:col-span-5">
            <Logo className="h-8 w-auto" />
            <p className="mt-4 max-w-[34ch] text-body text-sand-700">{t.footer.about}</p>

            <p className={`mt-8 ${labelClass}`}>{t.footer.serviceTitle}</p>
            {seller.phone ? (
              <a
                href={`tel:${seller.phone.replace(/\s+/g, "")}`}
                className="group mt-2 inline-flex items-center gap-2 text-lead font-semibold text-ink transition-colors duration-150 hover:text-brand-700"
              >
                <IconPhone className="h-4 w-4 shrink-0 text-brand-700 transition-transform duration-200 ease-out-quad group-hover:-rotate-6" />
                <span className="tnum">{seller.phone}</span>
              </a>
            ) : null}
            <p className="mt-1 text-meta text-sand-600">{t.announce.hours}</p>
            {seller.address ? (
              <p className="mt-4 max-w-[30ch] text-meta leading-relaxed text-sand-600">
                {seller.address}
              </p>
            ) : null}
          </div>

          {/* The three columns of ways through the shop. */}
          <nav
            aria-label={t.footer.navLabel}
            className="grid grid-cols-2 gap-x-6 gap-y-8 md:col-span-7 md:grid-cols-3 md:gap-8"
          >
            {columns.map((column, i) => (
              <div key={column.title} className={i === 2 ? "col-span-2 md:col-span-1" : undefined}>
                <h2 className={labelClass}>{column.title}</h2>
                <ul className="mt-3 space-y-2.5">
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        // Same rule as the shelf: a filtered listing is rendered
                        // per request, so it is fetched on the click, not before.
                        prefetch={!link.href.includes("?")}
                        className="inline-block py-0.5 text-body text-ink transition-colors duration-150 hover:text-brand-700"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-sand-200 pt-6 md:mt-12 md:flex-row md:items-center md:justify-between">
          <p className="text-meta text-sand-600">{t.footer.rights(year)}</p>
          <p className="inline-flex items-center gap-1.5 text-meta font-medium text-ink">
            <IconCash className="h-4 w-4 text-brand-700" />
            {t.footer.paymentNote}
          </p>
        </div>
      </div>
    </footer>
  );
}
