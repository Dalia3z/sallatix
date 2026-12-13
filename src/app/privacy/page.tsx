import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight text-brand-950">Privacy Policy</h1>
      <p className="mt-2 text-sm text-brand-900/60">Last updated: 2026</p>

      <div className="mt-8 space-y-6 rounded-2xl border border-brand-100 bg-surface p-8 text-sm leading-relaxed text-brand-900/80 shadow-card">
        <section>
          <h2 className="text-lg font-semibold text-brand-950">1. Data we collect</h2>
          <p className="mt-2">
            Sallatix collects the information you provide when you create an account
            (name and email), place orders (shipping address and phone number), and
            interact with the marketplace (orders, reviews, and messages).
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-brand-950">2. How we use it</h2>
          <p className="mt-2">
            We use your information to operate the marketplace, fulfil orders, connect
            buyers with sellers and couriers, and improve our services. We never sell
            your personal data.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-brand-950">3. Data sharing</h2>
          <p className="mt-2">
            Order details are shared only with the seller fulfilling your order and the
            courier delivering it. We do not share your data with third parties for
            marketing.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-brand-950">4. Security</h2>
          <p className="mt-2">
            Passwords are stored using strong one-way hashing, and sessions are
            signed. Access to data is restricted by role and enforced server-side.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-brand-950">5. Your rights</h2>
          <p className="mt-2">
            You may request access to, correction of, or deletion of your personal
            data at any time by contacting us.
          </p>
        </section>
      </div>
    </main>
  );
}
