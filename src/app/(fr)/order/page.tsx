import type { Metadata } from "next";
import { Link } from "@/components/locale-link";
import { LookupForm } from "./lookup-form";
import { getT, type Locale } from "@/lib/i18n";

export const metadata: Metadata = { title: getT("fr").order.trackingTitle };

/**
 * Where the footer's "Suivre une commande" goes.
 *
 * The form on top is the real lookup: reference plus the e-mail used on the
 * order, which mints the buyer's signed link and sends them to it. Below it
 * stays the explanation for someone who already has that link in their inbox,
 * and the account route for buyers who have an account.
 */
export default function OrderTrackingPage({ locale = "fr" }: { locale?: Locale } = {}) {
  const t = getT(locale);
  return (
    <main className="mx-auto max-w-[720px] px-4 py-12 md:py-16">
      <h1 className="font-display text-title font-semibold tracking-tight text-ink">
        {t.order.trackingTitle}
      </h1>
      <p className="mt-2 max-w-[62ch] text-body text-sand-700">{t.order.lookupIntro}</p>

      <LookupForm />

      <section className="mt-10 border-t border-sand-200 pt-6">
        <h2 className="text-meta font-semibold uppercase tracking-[0.12em] text-sand-600">
          {t.order.lookupExplainerTitle}
        </h2>
        <div className="mt-3 space-y-4 text-body text-sand-700">
          <p>{t.order.trackingBody}</p>
          <p>{t.order.trackingGuest}</p>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/account/orders"
            className="inline-flex h-11 items-center rounded-sm border border-sand-300 px-5 text-body font-medium text-ink transition-colors duration-150 hover:border-brand-600 hover:text-brand-700"
          >
            {t.account.myOrders}
          </Link>
          <Link
            href="/contact"
            className="inline-flex h-11 items-center rounded-sm border border-sand-300 px-5 text-body font-medium text-ink transition-colors duration-150 hover:border-brand-600 hover:text-brand-700"
          >
            {t.order.contactUs}
          </Link>
        </div>
      </section>
    </main>
  );
}
