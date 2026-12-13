import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms of Use" };

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight text-brand-950">Terms of Use</h1>
      <p className="mt-2 text-sm text-brand-900/60">Last updated: 2026</p>

      <div className="mt-8 space-y-6 rounded-2xl border border-brand-100 bg-surface p-8 text-sm leading-relaxed text-brand-900/80 shadow-card">
        <section>
          <h2 className="text-lg font-semibold text-brand-950">1. The marketplace</h2>
          <p className="mt-2">
            Sallatix is a marketplace that connects buyers, sellers, and couriers.
            Products are listed and fulfilled by independent sellers. Sallatix is not
            the seller of the products offered.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-brand-950">2. Accounts</h2>
          <p className="mt-2">
            You are responsible for maintaining the confidentiality of your account and
            for all activity under it. Accounts are personal and non-transferable.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-brand-950">3. Orders and payments</h2>
          <p className="mt-2">
            Orders are subject to seller confirmation and product availability. Payment
            is typically cash on delivery, collected by the courier at the time of
            delivery.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-brand-950">4. Prohibited conduct</h2>
          <p className="mt-2">
            You may not list prohibited or counterfeit items, engage in fraud, or misuse
            the platform. We may suspend accounts that violate these terms.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-brand-950">5. Liability</h2>
          <p className="mt-2">
            Sallatix provides the platform &quot;as is&quot;. To the extent permitted by
            law, we are not liable for disputes between buyers and sellers.
          </p>
        </section>
      </div>
    </main>
  );
}
