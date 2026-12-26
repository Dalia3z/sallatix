import type { Metadata } from "next";
import Link from "next/link";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t.order.trackingTitle };

/**
 * Where the footer's "Suivre une commande" goes. A guest's order lives behind
 * the signed link in their e-mail, so there is nothing to sign in to: this page
 * says where the link is, and offers the account route to buyers who have one.
 */
export default function OrderTrackingPage() {
  return (
    <main className="mx-auto max-w-[620px] px-4 py-12 md:py-16">
      <h1 className="border-b border-sand-200 pb-4 font-display text-title font-semibold tracking-tight text-ink">
        {t.order.trackingTitle}
      </h1>

      <div className="mt-6 space-y-4 text-body text-sand-700">
        <p>{t.order.trackingBody}</p>
        <p>{t.order.trackingGuest}</p>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/account/orders"
          className="inline-flex h-12 items-center rounded-sm bg-clay-600 px-6 text-body font-semibold text-white shadow-card transition-[background-color,transform] duration-150 ease-out-quad hover:bg-clay-700 active:translate-y-px"
        >
          {t.account.myOrders}
        </Link>
        <Link
          href="/contact"
          className="inline-flex h-12 items-center rounded-sm border border-sand-300 px-6 text-body font-medium text-ink transition-colors duration-150 hover:border-brand-600 hover:text-brand-700"
        >
          {t.order.contactUs}
        </Link>
      </div>
    </main>
  );
}
