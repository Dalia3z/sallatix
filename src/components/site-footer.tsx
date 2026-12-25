import Link from "next/link";
import { Logo } from "@/components/logo";
import { getSellerIdentity } from "@/components/seller-identity";
import { t } from "@/lib/i18n";

/**
 * Storefront footer.
 *
 * Every line here is something the store can back up: the delivery and returns
 * terms it applies, the phone number the owner answers, the legal pages it
 * publishes. The old version carried an e-mail newsletter form that collected an
 * address and did nothing with it, which reads as a broken promise to a buyer.
 *
 * On a phone the whole footer is centred: brand block full width, then the link
 * columns two per row with the legal column taking the full row under them, so
 * the footer ends on a full line instead of half of one. From sm up it is the
 * left-aligned four-column footer it always was.
 */
export function SiteFooter() {
  const seller = getSellerIdentity();
  const year = new Date().getFullYear();

  const columnClass = "text-center sm:text-left";

  return (
    <footer className="mt-4 border-t border-brand-100 bg-surface">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-5 px-4 py-8 sm:grid-cols-2 sm:gap-8 sm:py-12 lg:grid-cols-4">
        <div className="col-span-2 text-center sm:col-span-1 sm:text-left">
          <Logo className="mx-auto h-8 w-auto sm:mx-0" />
          <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-brand-900/75 sm:mx-0 sm:mt-3">
            {t.footer.about}
          </p>
          <p className="mt-3 text-sm font-medium text-brand-950 sm:mt-4">
            {t.footer.serviceTitle}
          </p>
          {seller.phone ? (
            <a
              href={`tel:${seller.phone.replace(/\s+/g, "")}`}
              className="mt-0.5 block text-sm text-brand-700 hover:underline"
            >
              {seller.phone}
            </a>
          ) : null}
          <p className="mt-0.5 text-xs text-brand-900/75">{t.announce.hours}</p>
          {seller.address ? (
            <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-brand-900/75 sm:mx-0">
              {seller.address}
            </p>
          ) : null}
        </div>

        <div className={columnClass}>
          <h2 className="text-sm font-semibold text-brand-950">{t.footer.shopTitle}</h2>
          <ul className="mt-2 space-y-1.5 text-sm sm:mt-3 sm:space-y-2">
            <li>
              <Link href="/products" className="break-words text-brand-900/75 hover:text-brand-900">
                {t.footer.allProducts}
              </Link>
            </li>
            <li>
              <Link href="/categories" className="break-words text-brand-900/75 hover:text-brand-900">
                {t.footer.categories}
              </Link>
            </li>
            <li>
              <Link
                href="/products?sort=newest"
                className="break-words text-brand-900/75 hover:text-brand-900"
              >
                {t.footer.newArrivals}
              </Link>
            </li>
            <li>
              <Link href="/cart" className="break-words text-brand-900/75 hover:text-brand-900">
                {t.footer.cart}
              </Link>
            </li>
          </ul>
        </div>

        <div className={columnClass}>
          <h2 className="text-sm font-semibold text-brand-950">{t.footer.helpTitle}</h2>
          <ul className="mt-2 space-y-1.5 text-sm sm:mt-3 sm:space-y-2">
            <li>
              <Link href="/delivery" className="break-words text-brand-900/75 hover:text-brand-900">
                {t.footer.delivery}
              </Link>
            </li>
            <li>
              <Link href="/returns" className="break-words text-brand-900/75 hover:text-brand-900">
                {t.footer.returns}
              </Link>
            </li>
            <li>
              <Link
                href="/account/orders"
                className="break-words text-brand-900/75 hover:text-brand-900"
              >
                {t.footer.trackOrder}
              </Link>
            </li>
            <li>
              <Link href="/contact" className="break-words text-brand-900/75 hover:text-brand-900">
                {t.footer.contact}
              </Link>
            </li>
          </ul>
        </div>

        <div className="col-span-2 text-center sm:col-span-1 sm:text-left">
          <h2 className="text-sm font-semibold text-brand-950">{t.footer.legalTitle}</h2>
          <ul className="mt-2 space-y-1.5 text-sm sm:mt-3 sm:space-y-2">
            <li>
              <Link href="/terms" className="break-words text-brand-900/75 hover:text-brand-900">
                {t.footer.terms}
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="break-words text-brand-900/75 hover:text-brand-900">
                {t.footer.privacy}
              </Link>
            </li>
            <li>
              <Link href="/login" className="break-words text-brand-900/75 hover:text-brand-900">
                {t.footer.signIn}
              </Link>
            </li>
            <li>
              <Link href="/register" className="break-words text-brand-900/75 hover:text-brand-900">
                {t.footer.register}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-brand-100">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-center text-xs text-brand-900/75 sm:flex-row sm:text-left">
          <p>{t.footer.rights(year)}</p>
          <p className="font-medium text-brand-900/80">{t.footer.paymentNote}</p>
        </div>
      </div>
    </footer>
  );
}
