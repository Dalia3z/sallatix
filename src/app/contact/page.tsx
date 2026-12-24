import type { Metadata } from "next";
import { t } from "@/lib/i18n";
import { getSellerIdentity } from "@/components/seller-identity";

export const metadata: Metadata = { title: t.contact.title };

export default function ContactPage() {
  const seller = getSellerIdentity();

  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight text-brand-950">
          {t.contact.title}
        </h1>
        <p className="mt-2 text-sm text-brand-900/70">{t.contact.subtitle}</p>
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

      <div className="mt-6 rounded-2xl border border-brand-100 bg-surface p-6 shadow-card">
        <h2 className="text-sm font-semibold text-brand-950">{t.contact.hours}</h2>
        <p className="mt-1 text-sm text-brand-900/70">{t.contact.hoursValue}</p>
        <p className="mt-3 text-sm text-brand-900/70">{t.order.payCash}</p>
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
    <div className="rounded-2xl border border-brand-100 bg-surface p-5 text-center shadow-card">
      <h2 className="text-sm font-semibold text-brand-950">{title}</h2>
      {href ? (
        <a
          href={href}
          className="mt-1 inline-block text-sm text-brand-600 hover:underline"
        >
          {value}
        </a>
      ) : (
        <p className="mt-1 text-sm text-brand-900/70">{value}</p>
      )}
    </div>
  );
}
