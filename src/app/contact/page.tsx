import type { Metadata } from "next";

export const metadata: Metadata = { title: "Contact Us" };

export default function ContactPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight text-brand-950">
          Contact Us
        </h1>
        <p className="mt-2 text-sm text-brand-900/70">
          We&apos;re here to help. Reach out and we&apos;ll get back to you.
        </p>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        <ContactCard
          emoji="📧"
          title="Email"
          value="support@sallatix.com"
          href="mailto:support@sallatix.com"
        />
        <ContactCard
          emoji="📞"
          title="Phone"
          value="+212 5 00 00 00 00"
          href="tel:+212500000000"
        />
        <ContactCard emoji="📍" title="Address" value="Casablanca, Morocco" />
      </div>

      <div className="mt-6 rounded-2xl border border-brand-100 bg-surface p-6 shadow-card">
        <h2 className="text-sm font-semibold text-brand-950">
          Customer support hours
        </h2>
        <p className="mt-1 text-sm text-brand-900/70">
          Monday – Friday, 9:00 – 18:00 (GMT+1)
        </p>
      </div>
    </main>
  );
}

function ContactCard({
  emoji,
  title,
  value,
  href,
}: {
  emoji: string;
  title: string;
  value: string;
  href?: string;
}) {
  return (
    <div className="rounded-2xl border border-brand-100 bg-surface p-5 text-center shadow-card">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-xl">
        {emoji}
      </div>
      <h2 className="mt-3 text-sm font-semibold text-brand-950">{title}</h2>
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
