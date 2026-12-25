import Link from "next/link";
import { Logo } from "@/components/logo";
import { t } from "@/lib/i18n";
import { getSellerIdentity } from "@/components/seller-identity";

/**
 * Storefront footer.
 *
 * Every line here is something the store can back up: the delivery and returns
 * terms it actually applies, the phone number the owner answers, the legal
 * pages it publishes. The previous version carried an e-mail newsletter form
 * that collected an address and did nothing with it, which reads as a broken
 * promise to a buyer, so it is gone rather than wired to nowhere.
 */
export function SiteFooter() {
  const seller = getSellerIdentity();
  const year = new Date().getFullYear();

  return (
    <footer className="mt-4 border-t border-brand-100 bg-surface">
      {/* Phone: the brand block takes the full width, then the three link
          columns sit two per row with one gutter between them and one between
          the rows, headings aligned because every column starts its own list the
          same way. From sm up this is the four-column footer it always was. */}
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-8 px-4 py-12 sm:grid-cols-2 sm:gap-8 lg:grid-cols-4">
        <div className="col-span-2 text-center sm:col-span-1 sm:text-left">
          <Logo className="mx-auto h-8 w-auto sm:mx-0" />
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-brand-900/70">
            {t.footer.about}
          </p>
          <p className="mt-4 text-sm font-medium text-brand-950">
            {t.footer.serviceTitle}
          </p>
          {seller.phone ? (
            <a
              href={`tel:${seller.phone.replace(/\s+/g, "")}`}
              className="mt-1 block text-sm text-brand-700 hover:underline"
            >
              {seller.phone}
            </a>
          ) : null}
          <p className="mt-1 text-xs text-brand-900/75">{t.announce.hours}</p>
          {seller.address ? (
            <p className="mt-2 max-w-xs text-xs leading-relaxed text-brand-900/75">
              {seller.address}
            </p>
          ) : null}
        </div>

        <div className="text-center sm:text-left">
          <h3 className="text-sm font-semibold text-brand-950">{t.footer.shopTitle}</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/products" className="text-brand-900/70 hover:text-brand-900">
                {t.footer.allProducts}
              </Link>
            </li>
            <li>
              <Link href="/categories" className="text-brand-900/70 hover:text-brand-900">
                {t.footer.categories}
              </Link>
            </li>
            <li>
              <Link
                href="/products?sort=newest"
                className="text-brand-900/70 hover:text-brand-900"
              >
                {t.footer.newArrivals}
              </Link>
            </li>
            <li>
              <Link href="/cart" className="text-brand-900/70 hover:text-brand-900">
                {t.footer.cart}
              </Link>
            </li>
          </ul>
        </div>

        <div className="text-center sm:text-left">
          <h3 className="text-sm font-semibold text-brand-950">{t.footer.helpTitle}</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/delivery" className="text-brand-900/70 hover:text-brand-900">
                {t.footer.delivery}
              </Link>
            </li>
            <li>
              <Link href="/returns" className="text-brand-900/70 hover:text-brand-900">
                {t.footer.returns}
              </Link>
            </li>
            <li>
              <Link
                href="/account/orders"
                className="text-brand-900/70 hover:text-brand-900"
              >
                {t.footer.trackOrder}
              </Link>
            </li>
            <li>
              <Link href="/contact" className="text-brand-900/70 hover:text-brand-900">
                {t.footer.contact}
              </Link>
            </li>
          </ul>
        </div>

        <div className="text-center sm:text-left">
          <h3 className="text-sm font-semibold text-brand-950">{t.footer.legalTitle}</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/terms" className="text-brand-900/70 hover:text-brand-900">
                {t.footer.terms}
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="text-brand-900/70 hover:text-brand-900">
                {t.footer.privacy}
              </Link>
            </li>
            <li>
              <Link href="/login" className="text-brand-900/70 hover:text-brand-900">
                {t.footer.signIn}
              </Link>
            </li>
            <li>
              <Link href="/register" className="text-brand-900/70 hover:text-brand-900">
                {t.footer.register}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-brand-100">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-brand-900/75 sm:flex-row">
          <p>{t.footer.rights(year)}</p>
          <p className="font-medium text-brand-900/70">{t.footer.paymentNote}</p>
        </div>
      </div>
    </footer>
  );
}
