import type { Metadata } from "next";
import { pageAlternates } from "@/lib/seo/alternates";
import { getT, type Locale } from "@/lib/i18n";
import { getSellerIdentity } from "@/components/seller-identity";

export const metadata: Metadata = {
  title: getT("fr").contact.title,
  description:
    "Une question sur une commande, une livraison ou un produit : écrivez-nous ou appelez-nous, du lundi au vendredi de 9h à 18h.",
  alternates: pageAlternates("/contact"),
};

export default function ContactPage({ locale = "fr" }: { locale?: Locale } = {}) {
  const t = getT(locale);
  const seller = getSellerIdentity();

  return (
    <main className="mx-auto max-w-[68ch] px-4 py-10 md:py-14">
      <div className="text-center">
        <h1 className="font-display text-title font-semibold tracking-tight text-ink">
          {t.contact.title}
        </h1>
        <p className="mt-2 text-sm text-sand-700">{t.contact.subtitle}</p>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {seller.phone ? (
          <ContactCard
            title={t.contact.phone}
            value={seller.phone}
            href={`tel:${seller.phone.replace(/\s+/g, "")}`}
          />
        ) : null}
        {seller.address ? (
          <ContactCard title={t.contact.address} value={seller.address} />
        ) : null}
      </div>

      <div className="mt-6 rounded-md border border-sand-200 bg-surface p-6">
        <h2 className="text-sm font-semibold text-ink">{t.contact.hours}</h2>
        <p className="mt-1 text-sm text-sand-700">{t.contact.hoursValue}</p>
        <p className="mt-3 text-sm text-sand-700">{t.order.payCash}</p>
      </div>
    </main>
  );
}

function ContactCard({
  title,
  value,
  href,
}: {
  title: string;
  value: string;
  href?: string;
}) {
  return (
    <div className="rounded-md border border-sand-200 bg-surface p-5 text-center">
      <h2 className="text-sm font-semibold text-ink">{title}</h2>
      {href ? (
        <a
          href={href}
          className="mt-1 inline-block text-sm text-brand-700 underline decoration-brand-300 underline-offset-4"
        >
          {value}
        </a>
      ) : (
        <p className="mt-1 text-sm text-sand-700">{value}</p>
      )}
    </div>
  );
}
