import type { Metadata } from "next";

export const metadata: Metadata = { title: "Contact Us" };

export default function ContactPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight text-brand-950">Contact Us</h1>
      <p className="mt-2 text-sm text-brand-900/70">
        We&apos;re here to help. Reach out and we&apos;ll get back to you.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-brand-100 bg-surface p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-brand-950">Email</h2>
          <p className="mt-1 text-sm text-brand-900/70">
            <a href="mailto:support@sallatix.com" className="text-brand-600 hover:underline">
              support@sallatix.com
            </a>
          </p>
        </div>
        <div className="rounded-2xl border border-brand-100 bg-surface p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-brand-950">Phone</h2>
          <p className="mt-1 text-sm text-brand-900/70">+212 5 00 00 00 00</p>
        </div>
        <div className="rounded-2xl border border-brand-100 bg-surface p-5 shadow-sm sm:col-span-2">
          <h2 className="text-sm font-semibold text-brand-950">Address</h2>
          <p className="mt-1 text-sm text-brand-900/70">
            Sallatix, Casablanca, Morocco
          </p>
        </div>
      </div>

      <div className="mt-8 rounded-2xl border border-brand-100 bg-surface p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-brand-950">Customer support hours</h2>
        <p className="mt-1 text-sm text-brand-900/70">
          Monday – Friday, 9:00 – 18:00 (GMT+1)
        </p>
      </div>
    </main>
  );
}
